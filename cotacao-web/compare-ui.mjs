import {compareOffers} from './compare.mjs';
const $=id=>document.getElementById(id), money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let offers=[];
function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;}
function render(){
  const result=compareOffers(offers,{productId:$('product').value,unit:'kg',quantity:Number($('quantity').value),city:$('city').value,demo:true});
  $('results').replaceChildren();$('excluded').replaceChildren();
  for(const [i,r] of result.comparable.entries()){
    const o=r.offer,c=text('article','','quote');
    c.append(text('h3',o.supplier),text('p',i===0?'Menor custo total entre ofertas comparáveis':'Oferta comparável','muted'),text('div',money(r.totalCents),'price'),text('p',money(o.packPriceCents)+' por pacote de '+o.packUnits+' kg'),text('p','Mercadoria: '+money(r.subtotalCents)),text('p','Frete: '+money(o.freightCents)+' · encargos: '+money(o.extraCents)),text('p','Desconto: '+money(r.discountCents)),text('p','Compra de '+r.purchased+' kg ('+r.packs+' pacotes); excedente: '+r.excess+' kg'),text('p','Validade: '+new Date(o.validUntil).toLocaleDateString('pt-BR'),'muted'));
    $('results').append(c);
  }
  if(!result.comparable.length)$('results').append(text('p','Nenhuma oferta com custo completo e condições confirmadas.'));
  for(const x of result.excluded)$('excluded').append(text('p',x.offer.supplier+': '+x.reason));
  if(!result.excluded.length)$('excluded').append(text('p','Nenhuma oferta excluída.'));
}
$('request').addEventListener('submit',e=>{e.preventDefault();try{render()}catch(err){$('status').textContent='DEMONSTRAÇÃO — '+err.message}});
try{const r=await fetch('data/offers-demo.json');if(!r.ok)throw Error('HTTP '+r.status);offers=await r.json();render()}catch(e){$('status').textContent='DEMONSTRAÇÃO — falha ao carregar ofertas: '+e.message}
