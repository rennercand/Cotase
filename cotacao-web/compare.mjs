// Cotase — deterministic comparison of actual offers, not market references.
// Integer centavos and whole base units in this first MVP.
const positive = n => Number.isSafeInteger(n) && n > 0;
const nonnegative = n => Number.isSafeInteger(n) && n >= 0;
export function compareOffers(offers, request, now = new Date()) {
  if (!positive(request.quantity) || request.quantity > 1000000 || !request.productId || !request.unit || !request.city || !Number.isFinite(now.getTime())) throw new Error('Pedido inválido');
  const comparable = [], excluded = [];
  for (const o of offers) {
    const reject = reason => excluded.push({offer:o, reason});
    if (o.kind !== 'offer' || o.productId !== request.productId || o.unit !== request.unit) {reject('Produto, especificação ou unidade incompatível');continue;}
    if (Boolean(o.demo) !== Boolean(request.demo)) {reject('Ambiente incompatível');continue;}
    if (!Number.isFinite(Date.parse(o.validUntil)) || Date.parse(o.validUntil) <= now.getTime()) {reject('Oferta vencida ou validade desconhecida');continue;}
    if (!Array.isArray(o.deliveryCities) || !o.deliveryCities.includes(request.city)) {reject('Entrega não confirmada para a cidade');continue;}
    if (![o.packUnits,o.minPacks,o.stepPacks].every(positive) || !nonnegative(o.availablePacks) || !positive(o.packPriceCents)) {reject('Quantidade, estoque ou preço não confirmado');continue;}
    if (![o.freightCents,o.extraCents,o.discountCents].every(nonnegative) || !positive(o.discountMinPacks) || o.taxIncluded !== true) {reject('Frete, encargos, tributos ou desconto não confirmados');continue;}
    const required=Math.max(o.minPacks,Math.ceil(request.quantity/o.packUnits));
    const packs=o.minPacks+Math.ceil((required-o.minPacks)/o.stepPacks)*o.stepPacks;
    if (packs>o.availablePacks) {reject('Estoque insuficiente');continue;}
    const purchased=packs*o.packUnits, subtotal=packs*o.packPriceCents;
    const discount=packs>=o.discountMinPacks?o.discountCents:0;
    const total=subtotal-discount+o.freightCents+o.extraCents;
    if (![purchased,subtotal,total].every(Number.isSafeInteger) || discount>subtotal || total<0) {reject('Valor fora dos limites');continue;}
    comparable.push({offer:o,packs,purchased,excess:purchased-request.quantity,subtotalCents:subtotal,discountCents:discount,totalCents:total});
  }
  comparable.sort((a,b)=>a.totalCents-b.totalCents || String(a.offer.id).localeCompare(String(b.offer.id)));
  return {comparable,excluded};
}
