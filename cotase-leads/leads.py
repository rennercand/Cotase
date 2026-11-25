"""Internal B2B discovery; no outreach or personal-contact collection."""
import argparse, csv, html, io, json, re, sys, unicodedata, zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parent
RFB='https://dadosabertos.rfb.gov.br/CNPJ/'
FIELDS=['cnpj','nome','municipio','uf','cnae','categoria','tipo','score','fonte','url','coletado_em','etapa','demo']
def norm(v):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(v or '')) if not unicodedata.combining(c)).strip().casefold()
def digits(v): return re.sub(r'\D','',str(v or ''))
def valid_cnpj(v):
    if len(v)!=14 or len(set(v))==1:return False
    for n in (12,13):
        weights=[2+i%8 for i in range(n)][::-1]
        r=sum(int(a)*b for a,b in zip(v[:n],weights))%11
        if int(v[n])!=(0 if r<2 else 11-r):return False
    return True
def csv_rows(path):
    with Path(path).open(encoding='utf-8-sig',newline='') as f:
        r=csv.DictReader(f,delimiter=';')
        if not {'cnpj','nome','municipio','uf','cnae','status','fonte'}.issubset(r.fieldnames or []):
            raise ValueError('Cabeçalho CSV incompatível; consulte README.')
        yield from r
def zip_rows(path):
    with zipfile.ZipFile(path) as z:
        for item in z.infolist():
            if item.is_dir():continue
            with z.open(item) as raw, io.TextIOWrapper(raw,encoding='latin-1',newline='') as stream:
                yield from csv.reader(stream,delimiter=';',quotechar='"')
def municipalities(path):
    result={}
    for row in zip_rows(path):
        if len(row)!=2 or not row[0].isdigit():raise ValueError('Leiaute de Municípios inesperado.')
        result[row[0]]=row[1]
    if not result:raise ValueError('Arquivo de municípios vazio.')
    return result
def rfb_rows(paths,municipios,uf,cities):
    names=municipalities(municipios)
    selected={code for code,name in names.items() if norm(name) in cities}
    for path in paths:
        for row in zip_rows(path):
            if len(row)!=30:raise ValueError('Leiaute de Estabelecimentos inesperado; validar competência.')
            if row[5]!='02' or row[19]!=uf or row[20] not in selected:continue
            cnpj=''.join(row[:3])
            yield dict(cnpj=cnpj,nome=row[4] or 'Estabelecimento '+cnpj,municipio=names[row[20]],uf=row[19],cnae=row[11],status='ATIVA',fonte='Receita Federal / CNPJ',url=RFB)
def classify(row,cfg,demo=False):
    cnpj=digits(row.get('cnpj'));cnae=digits(row.get('cnae'))
    if len(cnpj)!=14 or (not demo and not valid_cnpj(cnpj)) or len(cnae)!=7:return None
    if norm(row.get('status')) not in ('ativa','02'):return None
    if norm(row.get('uf'))!=norm(cfg['uf']):return None
    city=next((c for c in cfg['cities'] if norm(c)==norm(row.get('municipio'))),None)
    if city is None:return None
    rules=sorted(cfg['rules'],key=lambda r:len(r['prefix']),reverse=True)
    rule=next((r for r in rules if cnae.startswith(r['prefix'])),None)
    if rule is None:return None
    source=(row.get('fonte') or '').strip();name=(row.get('nome') or '').strip()
    if not name or not source:return None
    role=norm(row.get('tipo')) or rule['role']
    if role not in ('comprador','fornecedor','ambos'):return None
    url=(row.get('url') or '').strip()
    if url:
        p=urlparse(url)
        if p.scheme!='https' or not p.hostname or p.username or p.password:url=''
    return dict(cnpj=cnpj,nome=name,municipio=city,uf=cfg['uf'],cnae=cnae,categoria=rule['category'],tipo=role,score=min(100,int(rule['weight'])+int(cfg['cities'][city])),fonte='DEMO' if demo else source,url='' if demo else url,coletado_em=datetime.now(timezone.utc).isoformat(),etapa='encontrado',demo=demo)
def pipeline(rows,cfg,demo=False,suppression=()):
    blocked=set(suppression); found={};stats={'lidos':0,'excluidos':0,'duplicados':0,'suprimidos':0}
    for row in rows:
        stats['lidos']+=1
        x=classify(row,cfg,demo)
        if x is None:stats['excluidos']+=1;continue
        if x['cnpj'] in blocked:stats['suprimidos']+=1;continue
        old=found.get(x['cnpj'])
        if old:
            stats['duplicados']+=1
            if old['score']>=x['score']:continue
        found[x['cnpj']]=x
    return sorted(found.values(),key=lambda x:(-x['score'],x['cnpj'])),stats
def safe_cell(v):
    s=str(v)
    return "'"+s if s.lstrip().startswith(('=','+','-','@','\t','\r')) else s
def export(out,rows,stats,demo):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    with (out/'leads.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=FIELDS,delimiter=';');w.writeheader();w.writerows({k:safe_cell(x[k]) for k in FIELDS} for x in rows)
    (out/'stats.json').write_text(json.dumps(dict(stats,qualificados=len(rows),demo=demo),ensure_ascii=False,indent=2),encoding='utf-8')
    esc=lambda x:html.escape(str(x))
    table=''.join('<tr>'+''.join('<td>'+esc(x[k])+'</td>' for k in ('nome','municipio','tipo','categoria','score','fonte'))+'</tr>' for x in rows)
    banner='DEMONSTRAÇÃO — dados fictícios' if demo else 'USO INTERNO — não publicar ou compartilhar listas'
    page='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Cotase Leads</title><style>body{font:16px system-ui;margin:24px;background:#f5f7f3;color:#18372a}table{width:100%;border-collapse:collapse;background:white}td,th{text-align:left;padding:12px;border-bottom:1px solid #ddd}input{padding:12px;width:min(90%,420px)}.scroll{overflow:auto}</style><h1>Cotase Leads</h1><p>'+banner+'</p><p>Encontrados: '+str(stats['lidos'])+' · Qualificados por regras: '+str(len(rows))+' · Duplicados: '+str(stats['duplicados'])+'</p><p>Score de aderência, não de intenção de compra. Revisão humana obrigatória.</p><label>Filtrar <input id="q" type="search"></label><div class="scroll"><table><thead><tr><th>Empresa</th><th>Município</th><th>Tipo</th><th>Categoria</th><th>Score</th><th>Fonte</th></tr></thead><tbody>'+table+'</tbody></table></div><script>document.getElementById("q").addEventListener("input",e=>{const q=e.target.value.toLowerCase();document.querySelectorAll("tbody tr").forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q));});</script></html>'
    (out/'report.html').write_text(page,encoding='utf-8')
def main():
    p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--demo',action='store_true');g.add_argument('--csv',type=Path);g.add_argument('--rfb',type=Path,nargs='+')
    p.add_argument('--municipios',type=Path);p.add_argument('--config',type=Path,default=ROOT/'config.json');p.add_argument('--suppression',type=Path)
    a=p.parse_args()
    if a.rfb and not a.municipios:p.error('--rfb requer --municipios')
    try:
        cfg=json.loads(a.config.read_text(encoding='utf-8'));blocked=set()
        if a.suppression:blocked={digits(x) for x in a.suppression.read_text().splitlines() if x.strip()}
        if a.rfb: rows=rfb_rows(a.rfb,a.municipios,cfg['uf'],{norm(c) for c in cfg['cities']})
        else:rows=csv_rows(ROOT/'fixtures/demo.csv' if a.demo else a.csv)
        leads,stats=pipeline(rows,cfg,a.demo,blocked)
        out=ROOT/'exports'/('demo' if a.demo else 'real');export(out,leads,stats,a.demo)
        print(json.dumps(dict(stats,qualificados=len(leads)),ensure_ascii=False));print('Saída privada:',out)
    except (OSError,ValueError,KeyError,csv.Error,zipfile.BadZipFile) as e:
        print('ERRO:',e,file=sys.stderr);return 1
    return 0
if __name__=='__main__':raise SystemExit(main())
