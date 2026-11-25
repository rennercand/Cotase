import argparse, csv, hashlib, io, json, re, sys, unicodedata, os, tempfile
from datetime import datetime, timezone, date
from decimal import Decimal, InvalidOperation
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

INDEX='https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/hortigranjeiros-prohort/arquivo-de-dados/arquivos-de-dados'
LIMIT=40*1024*1024
FIXTURE=Path(__file__).parent/'fixtures'/'demo.csv'

def norm(s):
    return re.sub(r'[^a-z0-9]+','_',unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().lower()).strip('_')

class Links(HTMLParser):
    def __init__(self): super().__init__(); self.urls=[]
    def handle_starttag(self,tag,attrs):
        if tag=='a': self.urls.extend(v for k,v in attrs if k=='href' and v)

def official(url):
    p=urlparse(url)
    return p.scheme=='https' and p.hostname in ('www.gov.br','gov.br') and p.path.startswith('/conab/') and not p.username and not p.password

def fetch(url):
    if not official(url): raise ValueError('URL fora da origem Conab autorizada')
    req=Request(url,headers={'User-Agent':'CotacaoMVP/0.1 (consulta de dados publicos)','Accept':'text/csv,text/html,*/*'})
    # Impede redirects para origens não previstas; só URLs fixas da Conab são aceitas na CLI.
    from urllib.request import build_opener, HTTPRedirectHandler
    class Guard(HTTPRedirectHandler):
        def redirect_request(self,req,fp,code,msg,headers,newurl):
            if not official(newurl): raise ValueError('Redirecionamento fora da Conab')
            return super().redirect_request(req,fp,code,msg,headers,newurl)
    with build_opener(Guard()).open(req,timeout=30) as res:
        data=res.read(LIMIT+1)
        if len(data)>LIMIT: raise ValueError('Arquivo maior que o limite')
        return data

def discover(html):
    p=Links(); p.feed(html)
    urls=[urljoin(INDEX,u) for u in p.urls]
    urls=[u for u in urls if official(u) and re.search(r'precos[_-]diarios.*\.csv$',urlparse(u).path,re.I)]
    if not urls: raise ValueError('CSV diário não encontrado; baixe manualmente ou informe --url')
    return max(urls,key=lambda u: re.search(r'(\d{8})(?=\.csv$)',u).group(1) if re.search(r'(\d{8})(?=\.csv$)',u) else '')

ALIASES={
 'product':['produto','nome_produto','descricao_produto','produto_nome','nome'],
 'market':['ceasa','nome_ceasa','central','central_abastecimento','entreposto','praca','mercado'],
 'date':['data','data_cotacao','dt_cotacao','data_preco','data_referencia','dia'],
 'price':['preco_comum','preco_mais_comum','preco_medio','preco','valor','preco_r_kg','preco_kg','preco_medio_r_kg'],
 'unit':['unidade','unidade_medida','un','und','unidade_comercializacao','embalagem'],
 'variety':['variedade','classificacao','tipo_produto'], 'uf':['uf','estado']}

def parse_date(v):
    for f in ('%Y-%m-%d','%d/%m/%Y','%d-%m-%Y','%Y%m%d','%Y-%m-%d %H:%M:%S'):
        try: return datetime.strptime(v.strip(),f).date().isoformat()
        except ValueError: pass
    raise ValueError('data inválida')

def parse_price(v):
    v=v.strip().replace('R$','').replace(' ','').replace('\u00a0','')
    if ',' in v: v=v.replace('.','').replace(',','.')
    try: d=Decimal(v)
    except InvalidOperation: raise ValueError('preço inválido')
    if not d.is_finite() or d<=0 or d>10000000: raise ValueError('preço inválido')
    return float(d)

def decode(raw):
    try: return raw.decode('utf-8-sig')
    except UnicodeDecodeError: return raw.decode('cp1252')

def parse(raw, source_url, demo=False, mapping=None, default_unit=None, observed_at=None):
    txt=decode(raw)
    try: dialect=csv.Sniffer().sniff(txt[:8192], delimiters=';,\t|')
    except csv.Error: raise ValueError('Separador CSV não reconhecido')
    reader=csv.DictReader(io.StringIO(txt),dialect=dialect)
    fields={norm(x):x for x in (reader.fieldnames or [])}
    cols={k:next((fields[norm(a)] for a in aliases if norm(a) in fields),None) for k,aliases in ALIASES.items()}
    for k,v in (mapping or {}).items():
        if k not in cols or norm(v) not in fields: raise ValueError(f'Mapeamento inválido: {k}={v}')
        cols[k]=fields[norm(v)]
    if any(not cols[k] for k in ('product','market','date','price')) or (not cols['unit'] and not default_unit):
        raise ValueError(f'Colunas obrigatórias ausentes. Encontradas: {list(fields)}. Use --mapping e, apenas se documentado, --default-unit.')
    now=observed_at or datetime.now(timezone.utc).isoformat(); rows={}; errors=0; samples=[]
    for i,row in enumerate(reader,2):
        def get(k): return (row.get(cols[k]) or '').strip() if cols[k] else ''
        try:
            product,market,unit=get('product'),get('market'),get('unit') or default_unit or ''
            if not all((product,market,unit)): raise ValueError('campo vazio')
            d=parse_date(get('date')); price=parse_price(get('price'))
            if d>date.today().isoformat() and not demo: raise ValueError('data futura')
            item=dict(product=product,market=market,unit=unit,price=price,date=d,variety=get('variety'),uf=get('uf'),currency='BRL',kind='reference',source='DEMONSTRAÇÃO' if demo else 'Conab / Prohort',source_url=source_url,price_type=norm(cols['price']),collected_at=now,demo=demo)
            key=json.dumps([item[k] for k in ('source','product','market','variety','uf','unit','date','price_type')],ensure_ascii=False)
            item['id']=hashlib.sha256(key.encode()).hexdigest()[:24]
            if item['id'] in rows and rows[item['id']]['price']!=price: raise ValueError('duplicata com preço divergente; refine mapeamento')
            rows[item['id']]=item
        except ValueError as e:
            errors+=1
            if len(samples)<5: samples.append(f'linha {i}: {e}')
    if not rows or errors: raise ValueError(f'Importação rejeitada: {len(rows)} válidas, {errors} inválidas. {samples}')
    return list(rows.values())

def write_snapshot(path, rows, demo):
    path=Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    previous=[]
    if path.exists():
        old=json.loads(path.read_text(encoding='utf-8'))
        if old.get('demo')==demo: previous=old['quotes']
        elif demo: raise ValueError('Não sobrescreva dados reais com demonstração')
    merged={x['id']:x for x in previous}; merged.update({x['id']:x for x in rows})
    payload={'schema_version':1,'demo':demo,'generated_at':datetime.now(timezone.utc).isoformat(),'quotes':sorted(merged.values(),key=lambda x:(x['date'],x['product'],x['market']),reverse=True)}
    with tempfile.NamedTemporaryFile('w',encoding='utf-8',dir=path.parent,delete=False) as f:
        json.dump(payload,f,ensure_ascii=False,indent=2,allow_nan=False); tmp=f.name
    os.replace(tmp,path); return len(merged)

def main():
    p=argparse.ArgumentParser(); group=p.add_mutually_exclusive_group(required=True)
    group.add_argument('--demo',action='store_true'); group.add_argument('--conab',action='store_true'); group.add_argument('--csv',type=Path); group.add_argument('--url')
    p.add_argument('--out',default='data/quotes.json'); p.add_argument('--mapping',type=Path); p.add_argument('--default-unit'); args=p.parse_args()
    try:
        mapping=json.loads(args.mapping.read_text()) if args.mapping else None
        source=INDEX
        if args.demo: raw=FIXTURE.read_bytes(); source=''
        elif args.csv: raw=args.csv.read_bytes()
        else:
            source=args.url or discover(decode(fetch(INDEX))); raw=fetch(source)
        if len(raw)>LIMIT: raise ValueError('Arquivo maior que o limite')
        rows=parse(raw,source,args.demo,mapping,args.default_unit)
        n=write_snapshot(args.out,rows,args.demo); print(f'{len(rows)} registros coletados; {n} no histórico. Modo demo: {args.demo}')
    except (OSError,ValueError,TypeError,KeyError,csv.Error) as e:
        print(f'ERRO: {e}',file=sys.stderr); return 1
    return 0

if __name__=='__main__': raise SystemExit(main())
