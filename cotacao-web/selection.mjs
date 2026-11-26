import {compareOffers} from './compare.mjs';
export function referenceProductId(ref){
  if(ref.demo===true && ref.product==='Morango' && ref.variety==='Comum' && ref.unit==='kg')return 'morango-comum';
  if(typeof ref.productId==='string'&&ref.productId.trim())return ref.productId;
  return null;
}
export function candidatesFor(selected,offers,city,quantity,now=new Date()){
  const id=selected.kind==='offer'?selected.productId:referenceProductId(selected);
  if(!id)return {anchor:null,alternatives:[],reason:'Ainda não há ofertas vinculadas a esta especificação.'};
  const matching=offers.filter(o=>o.kind==='offer'&&o.productId===id&&o.unit===selected.unit&&o.demo===selected.demo);
  const result=compareOffers(matching,{productId:id,unit:selected.unit,city,quantity,demo:selected.demo},now);
  const anchor=selected.kind==='offer'?result.comparable.find(x=>x.offer.id===selected.id)||null:null;
  const alternatives=result.comparable.filter(x=>selected.kind!=='offer'||(x.offer.id!==selected.id&&x.offer.supplier!==selected.supplier));
  return {anchor,alternatives,reason:selected.kind==='offer'&&!anchor?(result.excluded.find(x=>x.offer.id===selected.id)?.reason||'Oferta indisponível'):null};
}
