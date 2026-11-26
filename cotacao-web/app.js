import {candidatesFor} from './selection.mjs';
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cents=n=>money(n/100);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const date=s=>String(s).split('-').reverse().join('/');
const refKey=q=>JSON.stringify([q.source,q.product,q.market,q.variety,q.uf,q.unit,q.price_type]);
let quotes=[],offers=[],selected=null,current=null;
function node(tag,value,cls){const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;}
function title(x){return x.product||x.productName||x.productId;}
function sourceLink(card,url){try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password){const a=node('a','Fonte original');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';card.append(a);}}catch{}}
function render(){
 const q=norm($('query').value),city=$('city').value,latest=new Map();
 for(const r of quotes){const k=refKey(r);if(!latest.has(k)||latest.get(k).date<r.date)latest.set(k,r);}
 const items=[...offers.filter(o=>o.deliveryCities?.includes(city)&&Date.parse(o.validUntil)>Date.now()),...latest.values()].filter(x=>norm(title(x)+' '+(x.variety||'')).includes(q));
 const results=$('results');results.replaceChildren();$('count').textContent=items.length+' resultados';
 for(const x of items){
  const isOffer=x.kind==='offer',card=node('article',undefined,'quote'),b=node('button',undefined,'product-card');
  b.type='button';b.append(node('span',isOffer?'Oferta'+(x.sponsored?' · Patrocinado':''):'Referência de mercado','muted'),node('strong',title(x)),node('span',isOffer?x.supplier+' · '+(x.originCity||'Origem não informada'):x.market,'muted'),node('span',isOffer?cents(x.packPriceCents)+' / '+x.packUnits+' '+x.unit:money(x.price)+' / '+x.unit,'price'),node('span',isOffer?(x.freightCents===null?'Frete a confirmar':'Entrega em '+city):'Cotação: '+date(x.date),'muted'),node('span','Ver e comparar','card-action'));
  b.addEventListener('click',()=>open(x));card.append(b);results.append(card);
 }
 if(!items.length)results.append(node('p','Nenhum produto encontrado.'));
}
function open(x){
 selected=x;$('detail-title').textContent=title(x);$('unit').textContent='('+x.unit+')';
 $('quantity').value=x.kind==='offer'?Math.min(1000000,Math.max(1,x.packUnits*x.minPacks)):1;
 const info=$('selected');info.replaceChildren(node('strong',x.kind==='offer'?x.supplier:x.market),node('p',x.kind==='offer'?cents(x.packPriceCents)+' por '+x.packUnits+' '+x.unit:'Referência: '+money(x.price)+' / '+x.unit+' · '+date(x.date),'muted'));
 sourceLink(info,x.source_url||x.sourceUrl);
 $('history').hidden=x.kind!=='reference';$('history').open=false;$('history-rows').replaceChildren();
 if(x.kind==='reference')for(const r of quotes.filter(y=>refKey(y)===refKey(x)).sort((a,b)=>b.date.localeCompare(a.date))){const tr=node('tr');tr.append(node('td',date(r.date)),node('td',money(r.price)+' / '+r.unit));$('history-rows').append(tr);}
 $('alternative').replaceChildren();refresh();$('detail').showModal();
}
function card(r,label){const o=r.offer,c=node('article',undefined,'quote');c.append(node('p',label,'muted'),node('h3',o.supplier),node('p',o.originCity||'Origem não informada','muted'),node('div',cents(r.totalCents),'price'),node('p','Frete: '+cents(o.freightCents)),node('p','Quantidade: '+r.purchased+' '+o.unit+(r.excess?' · excedente '+r.excess+' '+o.unit:'')),node('p','Encargos: '+cents(o.extraCents)+' · desconto: '+cents(r.discountCents),'muted'));sourceLink(c,o.source_url||o.sourceUrl);return c;}
function refresh(){
 if(!selected)return;
 const previous=$('alternative').value,quantity=Number($('quantity').value);
 try{
  current=candidatesFor(selected,offers,$('city').value,quantity);
  const select=$('alternative');select.replaceChildren();
  for(const r of current.alternatives){const option=node('option',r.offer.supplier+' — '+cents(r.totalCents));option.value=r.offer.id;select.append(option);}
  if(current.alternatives.some(r=>r.offer.id===previous))select.value=previous;
  select.disabled=!current.alternatives.length;pair();
 }catch(e){current=null;$('alternative').replaceChildren();$('alternative').disabled=true;$('pair').replaceChildren();$('note').textContent='Informe uma quantidade inteira válida.';}
}
function pair(){
 if(!current||!selected)return;
 const out=$('pair'),alt=current.alternatives.find(x=>x.offer.id===$('alternative').value);out.replaceChildren();
 if(current.anchor)out.append(card(current.anchor,'Anúncio selecionado'));
 else if(selected.kind==='reference'){const ref=node('article',undefined,'quote');ref.append(node('p','Referência — não é oferta','muted'),node('h3',selected.market),node('div',money(selected.price)+' / '+selected.unit,'price'));out.append(ref);}
 if(alt)out.append(card(alt,'Fornecedor escolhido'));
 let message=current.reason||'';
 if(!alt)message+=(message?' ':'')+'Nenhuma outra oferta compatível com a cidade e quantidade.';
 else if(current.anchor){const diff=current.anchor.totalCents-alt.totalCents;message=diff===0?'Mesmo custo total.':(diff>0?'Economia na alternativa: ':'A alternativa custa a mais: ')+cents(Math.abs(diff));}
 else if(selected.kind==='reference')message='Preço de referência não inclui condições comerciais; não representa economia confirmada.';
 $('note').textContent=message;
}
$('close').addEventListener('click',()=>$('detail').close());
$('query').addEventListener('input',render);$('city').addEventListener('change',()=>{render();refresh();});
$('quantity').addEventListener('input',refresh);$('alternative').addEventListener('change',pair);
async function init(){
 try{
  const response=await fetch('data/quotes.json',{cache:'no-cache'});if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();if(data.schema_version!==1||!Array.isArray(data.quotes)||typeof data.demo!=='boolean')throw Error('Contrato inválido');
  quotes=data.quotes.filter(x=>x.kind==='reference'&&x.demo===data.demo&&Number.isFinite(x.price)&&x.price>0&&typeof x.product==='string'&&typeof x.unit==='string');
  if(quotes.length!==data.quotes.length)throw Error('Registros inconsistentes');
  $('status').textContent=data.demo?'DEMONSTRAÇÃO — todos os preços e fornecedores são fictícios.':'Referências atualizadas em '+new Date(data.generated_at).toLocaleString('pt-BR');
  try{const response=await fetch(data.demo?'data/offers-demo.json':'data/offers.json',{cache:'no-cache'});if(!response.ok)throw Error('Ofertas indisponíveis');const rows=await response.json();if(!Array.isArray(rows))throw Error('Contrato inválido');offers=rows.filter(o=>o.demo===data.demo&&o.kind==='offer'&&Number.isSafeInteger(o.packPriceCents)&&o.packPriceCents>0&&Number.isSafeInteger(o.packUnits)&&o.packUnits>0&&Number.isSafeInteger(o.minPacks)&&o.minPacks>0&&Array.isArray(o.deliveryCities)&&typeof o.supplier==='string');}catch{$('status').textContent+=' · Sem catálogo de ofertas disponível.';}
  render();
 }catch(e){$('status').textContent='Não foi possível carregar preços: '+e.message;}
}
init();
