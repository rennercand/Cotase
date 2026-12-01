import {httpsUrl, loadListings, money, normalize, priceLabel, readListing} from './anuncios.mjs';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const publicSite = document.documentElement.hasAttribute('data-public-preview');

if (!publicSite) byId('local-catalog').hidden = false;

if (!publicSite && params.get('catalogo') === 'local') {
  byId('manual-panel').hidden = true;
  byId('local-panel').hidden = false;
  const mode = byId('comparison-mode');
  mode.href = 'comparar.html';
  mode.textContent = 'Comparar cotações informadas';
  await import('./compare-ui.mjs');
} else {
  setupManualComparison();
}

function setupManualComparison() {
  const form = byId('manual-comparison');
  const product = byId('manual-order');
  const selectedProduct = params.get('produto');
  if (selectedProduct && selectedProduct.length <= product.maxLength) product.value = selectedProduct;
  const quotes = byId('manual-quotes');
  const template = byId('manual-quote-template');
  const add = byId('manual-add');
  const status = byId('manual-status');
  const output = byId('manual-results');
  const fields = row => Object.fromEntries(Array.from(row.querySelectorAll('[data-field]'),
    field => [field.dataset.field, field]));
  const formatMoney = cents => money.format(cents / 100);
  let candidates = [];
  const fromPrice = new WeakSet();

  function text(tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function clearResult() {
    output.replaceChildren();
    status.textContent = 'Adicione pelo menos duas cotações completas para comparar.';
  }

  function setLink(anchor, value) {
    const url = httpsUrl(value);
    anchor.hidden = !url;
    if (url) anchor.href = url.href;
    else anchor.removeAttribute('href');
  }

  function priceSummary(input) {
    const unit = input.unit.value;
    const packaged = Boolean(unit) && !['kg', 'g', 'tonelada', 'litro', 'ml'].includes(unit);
    input['unit-weight-label'].hidden = !packaged;
    input['unit-weight'].disabled = !packaged;
    const cents = getCents(input['unit-price']);
    if (cents === null) {
      input['price-summary'].textContent = '';
      return null;
    }
    const kg = {kg: 1, g: 0.001, tonelada: 1000}[unit] ?? (packaged && input['unit-weight'].validity.valid
      ? input['unit-weight'].valueAsNumber : 0);
    const price = {cents, unit, from: fromPrice.has(input['unit-price'])};
    const perKg = kg > 0 && unit !== 'kg' ? (price.from ? 'A partir de ' : '') + formatMoney(cents / kg) + ' / kg' : '';
    input['price-summary'].textContent = [priceLabel(price), perKg].filter(Boolean).join(' · ');
    return {price, perKg};
  }

  function showUnitPrices() {
    const listing = byId('unit-results');
    listing.replaceChildren();
    for (const [index, row] of Array.from(quotes.children).entries()) {
      const input = fields(row);
      input.shipping.hidden = !product.value.trim();
      const summary = priceSummary(input);
      if (!summary || !product.value.trim()) continue;
      const card = text('article', '', 'quote');
      card.append(text('h3', input.supplier.value.trim() || 'Cotação ' + (index + 1)));
      if (input.variant.value.trim()) card.append(text('p', input.variant.value.trim()));
      card.append(text('p', priceLabel(summary.price), 'price'));
      if (summary.perKg) card.append(text('p', summary.perKg, 'muted'));
      listing.append(card);
    }
    byId('unit-comparison').hidden = !listing.children.length;
    byId('unit-comparison-title').textContent = product.value.trim() + ' · preços por apresentação';
    byId('unit-status').textContent = 'Caixa e quilo são comparáveis por peso quando o peso líquido da caixa está informado.';
  }

  function applyPrice(input, details) {
    const price = details.price;
    input['unit-price'].value = price ? (price.cents / 100).toFixed(2) : '';
    if (price?.from) fromPrice.add(input['unit-price']);
    else fromPrice.delete(input['unit-price']);
    input.unit.value = price?.unit ?? '';
    input['unit-weight'].value = details.packageKg ?? '';
    const hints = [
      details.keywords?.length ? 'Identificado: ' + details.keywords.join(', ') : '',
      details.minimum ? 'Pedido mínimo: ' + details.minimum : '',
      details.ambiguous ? 'Há mais de um preço. Confira qual se aplica à apresentação escolhida.'
        : !price ? 'Sob consulta. Confira o valor com o fornecedor.' : '',
    ];
    input['ad-status'].textContent = hints.filter(Boolean).join(' · ');
  }

  function applyListing(input, entry) {
    input['ad-text'].value = '';
    input['ad-url'].value = '';
    input.supplier.value = entry?.source.name ?? '';
    input.variant.value = entry?.ad?.title.slice(0, 140) ?? entry?.label.slice(0, 140) ?? '';
    input.products.value = '';
    input.extras.value = '';
    applyPrice(input, entry?.ad ?? {});
    if (!entry) input['ad-status'].textContent = '';
    const sourceUrl = entry?.ad?.sourceUrl ?? entry?.source.url;
    const contactUrl = entry?.ad?.contactUrl ?? entry?.source.contactUrl ?? sourceUrl;
    setLink(input.source, sourceUrl === contactUrl ? null : sourceUrl);
    setLink(input.contact, contactUrl);
    setLink(input['ship-contact'], contactUrl);
    clearShipping(input, true);
    clearResult();
    showUnitPrices();
  }

  function clearShipping(input, clearFields) {
    if (clearFields) {
      for (const field of ['ship-origin', 'ship-destination', 'ship-weight', 'ship-size']) input[field].value = '';
    }
    input['ship-message'].value = '';
    input['ship-message-label'].hidden = true;
    input['ship-status'].textContent = '';
  }

  function prepareShipping(input) {
    clearShipping(input, false);
    const origin = input['ship-origin'].value.trim();
    const destination = input['ship-destination'].value.trim();
    const weight = input['ship-weight'].value.trim();
    const dimensions = input['ship-size'].value.trim();
    const cep = /^\d{5}-?\d{3}$/;
    if (!cep.test(origin) || !cep.test(destination) || !/^\d+(?:[,.]\d{1,3})?$/.test(weight)
        || Number(weight.replace(',', '.')) <= 0) {
      input['ship-status'].textContent = 'Informe os dois CEPs e o peso da remessa em kg.';
      return;
    }
    const format = value => value.replace(/^(\d{5})-?(\d{3})$/, '$1-$2');
    const description = [product.value.trim(), input.variant.value.trim(), byId('order-quantity').value.trim()]
      .filter(Boolean).join(' · ');
    input['ship-message'].value = [
      'Olá! Gostaria de cotar a entrega de ' + description + '.',
      'Origem: ' + format(origin) + ' | Destino: ' + format(destination),
      'Peso da remessa: ' + weight + ' kg',
      dimensions ? 'Dimensões (cm): ' + dimensions : '',
      'Qual é o valor da entrega, o prazo e a condição de transporte?',
    ].filter(Boolean).join('\n');
    input['ship-message-label'].hidden = false;
    input['ship-status'].textContent = 'Pedido pronto. Use o canal de contato para enviar, e informe o valor recebido em frete e encargos.';
  }

  function matchingEntries() {
    const value = product.value.trim();
    if (!value) return [];
    const canonical = readListing(value).keywords.map(normalize);
    const words = canonical.length ? canonical : [normalize(value)];
    return candidates.filter(entry => words.every(word => entry.searchable.includes(word)));
  }

  function fillChoices(input, matching = matchingEntries()) {
    const before = input.listing.value;
    input.listing.replaceChildren(new Option('Preencher ou ler outro anúncio', ''));
    for (const entry of matching) input.listing.add(new Option(entry.label + ' · ' + entry.source.name, entry.id));
    input.listing.value = matching.some(entry => entry.id === before) ? before : '';
    input['listing-label'].hidden = !matching.length;
    if (before && !input.listing.value) applyListing(input, null);
  }

  function addQuote() {
    const row = template.content.firstElementChild.cloneNode(true);
    const inputs = fields(row);
    fillChoices(inputs);
    inputs.shipping.hidden = !product.value.trim();
    inputs.listing.addEventListener('change', () => applyListing(inputs, candidates.find(entry => entry.id === inputs.listing.value)));
    inputs['read-ad'].addEventListener('click', () => {
      const value = inputs['ad-text'].value.trim();
      if (!value) {
        inputs['ad-status'].textContent = 'Cole o trecho com o produto e o preço.';
        return;
      }
      const advertised = readListing(value);
      const expected = readListing(product.value).keywords;
      if (expected.length && advertised.keywords.length && !expected.some(keyword => advertised.keywords.includes(keyword))) {
        inputs['ad-status'].textContent = 'O anúncio indica outro produto: ' + advertised.keywords.join(', ') + '.';
        return;
      }
      const url = inputs['ad-url'].value.trim();
      if (url && !httpsUrl(url)) {
        inputs['ad-status'].textContent = 'Use um link público que comece com https://.';
        return;
      }
      if (!product.value.trim() && advertised.keywords.length === 1) {
        product.value = advertised.keywords[0];
        for (const quote of quotes.children) fillChoices(fields(quote));
      }
      const header = value.split(/\r?\n/)[0];
      if (header.length <= 140 && !/r\$/i.test(header) && readListing(header).keywords.length) inputs.variant.value = header;
      if (url) {
        setLink(inputs.source, null);
        setLink(inputs.contact, url);
        setLink(inputs['ship-contact'], url);
      }
      applyPrice(inputs, advertised);
      inputs['ad-status'].closest('details').open = true;
      showUnitPrices();
    });
    inputs['unit-price'].addEventListener('input', () => fromPrice.delete(inputs['unit-price']));
    inputs.shipping.addEventListener('input', () => clearShipping(inputs, false));
    inputs.shipping.addEventListener('toggle', () => {
      if (!inputs.shipping.open) clearShipping(inputs, true);
    });
    inputs['ship-prepare'].addEventListener('click', () => prepareShipping(inputs));
    inputs.remove.addEventListener('click', () => {
      row.remove();
      if (quotes.children.length < 2) addQuote();
      clearResult();
      showUnitPrices();
      add.focus();
    });
    quotes.append(row);
    return inputs;
  }

  function getCents(input) {
    if (!input.value || !input.validity.valid) return null;
    const cents = Math.round(input.valueAsNumber * 100);
    return Number.isSafeInteger(cents) ? cents : null;
  }

  function suggestSuppliers() {
    const excluded = new Set();
    const rows = Array.from(quotes.children, fields).slice(0, 2);
    for (const input of rows) {
      const current = candidates.find(entry => entry.id === input.listing.value);
      if (current) excluded.add(current.source.id);
    }
    const options = matchingEntries().sort((a, b) => Number(Boolean(b.ad)) - Number(Boolean(a.ad)));
    for (const input of rows) {
      if (input.supplier.value || input['unit-price'].value || input.products.value || input['ad-text'].value) continue;
      const entry = options.find(option => !excluded.has(option.source.id));
      if (!entry) break;
      excluded.add(entry.source.id);
      input.listing.value = entry.id;
      applyListing(input, entry);
    }
  }

  function render(event) {
    event.preventDefault();
    const order = [product.value.trim(), byId('order-quantity').value.trim()].filter(Boolean).join(' · ');
    output.replaceChildren();
    if (!product.value.trim()) {
      status.textContent = 'Informe o produto e a quantidade do pedido.';
      return;
    }
    const entered = Array.from(quotes.children, row => {
      const inputs = fields(row);
      const supplier = inputs.supplier.value.trim();
      const products = getCents(inputs.products);
      const extras = getCents(inputs.extras);
      return {supplier, products, extras};
    });
    const complete = entered.filter(row => row.supplier && row.products !== null && row.extras !== null)
      .map(row => ({...row, total: row.products + row.extras}))
      .sort((a, b) => a.total - b.total || a.supplier.localeCompare(b.supplier, 'pt-BR'));
    if (complete.length < 2) {
      status.textContent = 'Preencha fornecedor, mercadoria, frete e encargos de pelo menos duas cotações.';
      return;
    }
    const omitted = entered.length - complete.length;
    status.textContent = `${order} · ${complete.length} cotações completas`
      + (omitted ? ` · ${omitted} em aberto` : '');
    const lowest = complete[0].total;
    const tie = complete[1].total === lowest;
    for (const row of complete) {
      const first = row.total === lowest;
      const card = text('article', '', first ? 'quote offer-lowest' : 'quote');
      card.append(
        text('h3', row.supplier), text('p', formatMoney(row.total), 'price'),
        text('p', 'Mercadoria ' + formatMoney(row.products) + ' · Frete e encargos ' + formatMoney(row.extras), 'muted'),
      );
      if (first) card.append(text('p', tie ? 'Empate no menor total' : 'Menor total informado'));
      output.append(card);
    }
  }

  const firstQuote = addQuote();
  const secondQuote = addQuote();
  add.disabled = false;
  byId('manual-submit').disabled = false;
  add.addEventListener('click', () => {
    clearResult();
    addQuote().supplier.focus();
  });
  form.addEventListener('input', event => {
    if (event.target === product) {
      for (const row of quotes.children) {
        const input = fields(row);
        fillChoices(input);
        clearShipping(input, true);
      }
    }
    if (event.target.closest('[data-field="shipping"]')) return;
    clearResult();
    showUnitPrices();
  });
  form.addEventListener('submit', render);
  product.addEventListener('change', suggestSuppliers);

  window.addEventListener('pagehide', () => {
    for (const row of quotes.children) clearShipping(fields(row), true);
  });

  Promise.all([fetch('data/comercio-local.json').then(response => response.ok ? response.json() : null), loadListings()])
    .then(([directory, listings]) => {
      candidates = (directory?.sources ?? []).flatMap(source => {
        const ads = listings.filter(row => row.sourceId === source.id);
        return [
          ...ads.map(ad => ({id: ad.id, ad, source, label: ad.title,
            searchable: normalize([ad.title, ...ad.keywords].join(' '))})),
          {id: source.id, source, label: source.products.join(' · '),
            searchable: normalize(source.products.join(' '))},
        ];
      });
      const products = [...new Set(candidates.flatMap(entry => readListing(entry.label).keywords))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
      for (const name of products) byId('order-products').append(new Option(name, name));
      const entries = matchingEntries();
      for (const row of quotes.children) fillChoices(fields(row), entries);
      const current = candidates.find(entry => entry.id === (params.get('anuncio') || params.get('fonte')));
      if (current && !firstQuote.supplier.value) {
        firstQuote.listing.value = entries.includes(current) ? current.id : '';
        applyListing(firstQuote, current);
      }
      const second = candidates.find(entry => entry.id === params.get('segunda'));
      if (second && !secondQuote.supplier.value) {
        secondQuote.listing.value = entries.includes(second) ? second.id : '';
        applyListing(secondQuote, second);
      }
      suggestSuppliers();
    })
    .catch(() => {});
  showUnitPrices();
}
