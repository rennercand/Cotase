import {httpsUrl, money, normalize, priceLabel, readListing} from './anuncios.mjs';

export const retailItemKey = row => 'loja:' + row.sourceId + ':' + row.ean;
export const listingItemKey = row => 'anuncio:' + row.id;
export const sourceItemKey = (sourceId, product) => 'fornecedor:' + sourceId + ':' + product;

function groupFor(title) {
  if (/^(?:suco|conservas?|polpa|geleia)\b/i.test(title)) return title;
  return readListing(title).keywords[0] ?? title;
}

function unitWeight(unit) {
  const size = /^(?:embalagem|bandeja) de (\d+(?:[,.]\d+)?) (kg|g)$/.exec(unit ?? '');
  return size ? Number(size[1].replace(',', '.')) / (size[2] === 'g' ? 1000 : 1) : null;
}

export function centsPerKg(price, packageKg) {
  if (!price?.unit || !Number.isSafeInteger(price.cents) || price.cents <= 0) return null;
  const kg = {kg: 1, g: 0.001, tonelada: 1000}[price.unit] ?? packageKg;
  return kg > 0 ? Math.round(price.cents / kg) : null;
}

const displayDate = value => value.split('-').reverse().join('/');
const checkedAt = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short',
});

export function setupProductComparison(sources, listings, retail) {
  const byId = id => document.getElementById(id);
  const dialog = byId('product-comparison');
  const title = byId('product-comparison-title');
  const product = byId('comparison-product');
  const option = byId('comparison-option');
  const firstSlot = byId('comparison-first');
  const secondSlot = byId('comparison-second');
  const feedback = byId('comparison-feedback');
  const order = byId('comparison-order');
  const template = byId('comparison-item');
  const sourceMap = new Map(sources.map(source => [source.id, source]));
  const items = [
    ...retail.filter(row => sourceMap.has(row.sourceId)).map(row => ({
      id: retailItemKey(row), source: sourceMap.get(row.sourceId), title: row.title, group: row.product,
      price: {cents: row.cents, unit: row.unit, from: false}, kg: unitWeight(row.unit), ean: row.ean,
      classification: 'Preço registrado em loja · ' + displayDate(row.observedOn),
      sourceUrl: row.sourceUrl,
    })),
    ...listings.filter(row => sourceMap.has(row.sourceId)).map(row => ({
      id: listingItemKey(row), listingId: row.id, source: sourceMap.get(row.sourceId), title: row.title,
      group: groupFor(row.title), price: row.price, kg: row.packageKg, minimum: row.minimum,
      classification: 'Anúncio consultado em ' + checkedAt.format(new Date(row.observedAt)),
      sourceUrl: row.sourceUrl, contactUrl: row.contactUrl,
    })),
    ...sources.flatMap(source => source.products.map(name => ({
      id: sourceItemKey(source.id, name), source, title: name, group: groupFor(name),
      sourceUrl: source.url, classification: source.channel === 'published' ? 'Consulte o anúncio na fonte' : 'Consulte o fornecedor',
    }))),
  ];
  const byKey = new Map(items.map(item => [item.id, item]));
  const groups = new Map(items.map(item => [normalize(item.group), item.group]));
  let first;
  let second;
  let trigger;

  function setLink(anchor, url) {
    const parsed = httpsUrl(url);
    anchor.hidden = !parsed;
    if (parsed) anchor.href = parsed.href;
  }

  function resultFor(view) {
    if (!view) return null;
    const {item, fields} = view;
    const manual = !item.price;
    const unit = manual ? fields.unit.value : item.price.unit;
    const weightNeeded = manual && unit && unit !== 'kg';
    fields['weight-label'].hidden = !weightNeeded;
    const price = manual
      ? fields.amount.validity.valid && fields.amount.value && unit
        ? {cents: Math.round(fields.amount.valueAsNumber * 100), unit, from: false} : null
      : item.price;
    const weight = manual ? weightNeeded && fields.weight.validity.valid ? fields.weight.valueAsNumber : null : item.kg;
    const perKg = centsPerKg(price, weight);
    fields.price.textContent = price ? priceLabel(price) : 'Preço sob consulta';
    fields.basis.hidden = !perKg || unit === 'kg';
    if (perKg && unit !== 'kg') {
      fields.basis.textContent = priceLabel({cents: perKg, unit: 'kg', from: price.from});
    }
    fields.origin.textContent = [manual && price ? 'Preço informado nesta tela' : item.classification,
      item.minimum ? 'Pedido mínimo ' + item.minimum : ''].filter(Boolean).join(' · ');
    return {item, price, perKg};
  }

  function showItem(slot, item) {
    const card = template.content.firstElementChild.cloneNode(true);
    const fields = Object.fromEntries([...card.querySelectorAll('[data-part]')].map(node => [node.dataset.part, node]));
    fields.title.textContent = item.title;
    fields.supplier.textContent = item.source.name + ' · ' + item.source.city;
    fields.manual.hidden = Boolean(item.price);
    setLink(fields.source, item.sourceUrl);
    setLink(fields.contact, item.contactUrl ?? item.source.contactUrl ?? item.source.url);
    card.addEventListener('input', update);
    slot.replaceChildren(card);
    return {item, fields};
  }

  function update() {
    const a = resultFor(first);
    const b = resultFor(second);
    if (!a) return;
    const sameGroup = b && normalize(a.item.group) === normalize(b.item.group);
    if (!b) {
      feedback.textContent = option.options.length > 1
        ? 'Escolha uma segunda opção para comparar.'
        : 'Nenhuma outra oferta cadastrada para este produto. Você pode escolher outro produto.';
    } else if (!a.price || !b.price) {
      feedback.textContent = 'Informe o preço e a unidade de cada produto sob consulta para comparar os valores.';
    } else if (!sameGroup || a.price.from || b.price.from) {
      feedback.textContent = 'Confira a apresentação e as condições de cada preço.';
    } else {
      const sameSku = a.item.ean && a.item.ean === b.item.ean && a.price.unit === b.price.unit;
      const comparableByWeight = a.perKg !== null && b.perKg !== null;
      const difference = comparableByWeight ? Math.abs(a.perKg - b.perKg) : sameSku ? Math.abs(a.price.cents - b.price.cents) : null;
      if (difference === null) {
        feedback.textContent = 'A diferença depende de uma unidade equivalente ou do peso líquido das embalagens.';
      } else {
        const basis = comparableByWeight ? 'por kg' : 'na mesma apresentação';
        feedback.textContent = (difference ? 'Diferença ' + basis + ' de ' + money.format(difference / 100)
          : 'Mesmo preço ' + basis) + '. Valores sem frete.';
      }
    }
    const params = new URLSearchParams({produto: a.item.group, fonte: a.item.source.id});
    if (a.item.listingId) params.set('anuncio', a.item.listingId);
    if (sameGroup) params.set('segunda', b.item.listingId ?? b.item.source.id);
    order.href = 'comparar.html?' + params;
    order.hidden = Boolean(b && !sameGroup);
  }

  function refreshOptions() {
    second = null;
    secondSlot.replaceChildren();
    const choices = items.filter(item => item.id !== first.item.id && normalize(item.group) === product.value)
      .sort((a, b) => Number(Boolean(b.price)) - Number(Boolean(a.price))
        || Number(a.source.id === first.item.source.id) - Number(b.source.id === first.item.source.id));
    option.replaceChildren(new Option('Selecione uma opção', ''));
    for (const item of choices) {
      const detail = item.price ? priceLabel(item.price) : 'Sob consulta';
      option.add(new Option(item.title + ' — ' + item.source.name + ' · ' + detail, item.id));
    }
    option.disabled = !choices.length;
    update();
  }

  product.addEventListener('change', refreshOptions);
  option.addEventListener('change', () => {
    const item = byKey.get(option.value);
    second = item ? showItem(secondSlot, item) : null;
    if (!second) secondSlot.replaceChildren();
    update();
  });
  dialog.addEventListener('close', () => {
    first = null;
    second = null;
    firstSlot.replaceChildren();
    secondSlot.replaceChildren();
    if (trigger?.isConnected) trigger.focus({preventScroll: true});
    trigger = null;
  });

  return (key, button) => {
    const item = byKey.get(key);
    if (!item || dialog.open) return;
    trigger = button;
    first = showItem(firstSlot, item);
    title.textContent = 'Comparar ' + item.group.toLocaleLowerCase('pt-BR');
    const sorted = [...groups].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
    product.replaceChildren(...sorted.map(([value, label]) => new Option(label, value)));
    product.value = normalize(item.group);
    refreshOptions();
    dialog.showModal();
    (option.disabled ? product : option).focus({preventScroll: true});
  };
}
