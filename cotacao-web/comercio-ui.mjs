import {brazilDate, httpsUrl, loadListings, money, normalize, priceLabel, readListing} from './anuncios.mjs';
import {listingItemKey, retailItemKey, setupProductComparison, sourceItemKey} from './comparar-produtos.mjs';

const query = document.getElementById('commerce-query');
const city = document.getElementById('commerce-city');
const channel = document.getElementById('commerce-channel');
const status = document.getElementById('commerce-status');
const results = document.getElementById('commerce-results');
let supplierKind = 'all';
let savedOnly = false;
let refreshDirectory = () => {};
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('cotase.savedSuppliers') || '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => typeof id === 'string'));
} catch { /* Favorites remain usable in memory when storage is unavailable. */ }
const isProducer = source => /produtor/i.test(source.type);
function updateSavedCount() {
  document.getElementById('saved-count').textContent = saved.size;
  document.getElementById('saved-toggle').setAttribute('aria-pressed', String(savedOnly));
}
function saveButton(source) {
  const button = text('button', saved.has(source.id) ? '♥' : '♡', 'save-supplier');
  button.type = 'button';
  button.setAttribute('aria-label', 'Salvar ' + source.name);
  button.setAttribute('aria-pressed', String(saved.has(source.id)));
  button.addEventListener('click', () => {
    saved.has(source.id) ? saved.delete(source.id) : saved.add(source.id);
    try { localStorage.setItem('cotase.savedSuppliers', JSON.stringify([...saved])); } catch {}
    if (savedOnly) {
      refreshDirectory();
      document.getElementById('saved-toggle').focus();
    } else {
      for (const cardButton of results.querySelectorAll('.save-supplier')) {
        if (cardButton.dataset.sourceId === source.id) {
          cardButton.textContent = saved.has(source.id) ? '♥' : '♡';
          cardButton.setAttribute('aria-pressed', String(saved.has(source.id)));
        }
      }
      updateSavedCount();
    }
  });
  button.dataset.sourceId = source.id;
  return button;
}
const channels = {
  published: 'Preço publicado',
  catalog: 'Catálogo da loja',
  contact: 'Sob consulta',
};
const actions = {
  published: 'Ver preço na fonte',
  catalog: 'Abrir catálogo',
  contact: 'Falar com fornecedor',
};

function text(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function sourceLink(label, url, className) {
  const link = text('a', label + ' ↗', className);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

async function loadRetail() {
  try {
    const response = await fetch('data/precos-regionais.json');
    if (!response.ok) return [];
    const data = await response.json();
    if (data.schemaVersion !== 1 || data.provider !== 'PreçoMelhor' || !Array.isArray(data.records)) return [];
    const today = Date.parse(brazilDate());
    return data.records.filter(row => {
      const age = today - Date.parse(row.observedOn);
      return age >= 0 && age <= 7 * 86400000 && Number.isSafeInteger(row.cents) && row.cents > 0;
    });
  } catch {
    return [];
  }
}

function productTrigger(title, key, openComparison, className = '') {
  const button = text('button', title, 'product-trigger' + (className ? ' ' + className : ''));
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => openComparison(key, button));
  return button;
}

function priceRows(rows, matchingProduct, openComparison) {
  const section = text('div', '', 'retail-prices');
  const list = text('ul', '', 'retail-items');
  const products = new Set();
  const displayed = [];
  for (const row of rows) {
    if (displayed.length >= (matchingProduct ? 4 : 3)) break;
    if (!matchingProduct && products.has(row.product)) continue;
    displayed.push(row);
    products.add(row.product);
  }
  for (const row of displayed) {
    const item = text('li', '', '');
    item.append(
      productTrigger(row.title, retailItemKey(row), openComparison, 'retail-product'),
      text('strong', money.format(row.cents / 100), 'retail-value'),
      text('span', ' / ' + row.unit, 'retail-unit'),
      text('small', 'Registrado em ' + row.observedOn.split('-').reverse().join('/'), 'retail-date'),
    );
    list.append(item);
  }
  const original = httpsUrl(rows[0].sourceUrl);
  section.append(list);
  if (original?.hostname === 'www.precomelhor.com.br') {
    section.append(sourceLink('Ver registro da loja', original.href, 'commerce-compare'));
  }
  return section;
}

function announcementReader(source) {
  const details = text('details', '', 'retail-reader');
  const label = text('label', 'Cole o trecho com produto, preço e unidade');
  const input = document.createElement('textarea');
  input.rows = 3;
  input.maxLength = 8000;
  label.append(input);
  const button = text('button', 'Ler preço');
  button.type = 'button';
  const output = text('p', '', 'retail-reader-result');
  output.setAttribute('role', 'status');
  input.addEventListener('input', () => { output.textContent = ''; });
  button.addEventListener('click', () => {
    const ad = readListing(input.value.trim());
    const expected = readListing(source.products.join(' ')).keywords;
    const otherProduct = expected.length && ad.keywords.length && !expected.some(keyword => ad.keywords.includes(keyword));
    output.textContent = otherProduct ? 'O texto menciona outro produto.'
      : ad.price ? priceLabel(ad.price) + (ad.minimum ? ' · Pedido mínimo ' + ad.minimum : '') + ' · Lido do texto'
      : !input.value.trim() ? 'Cole o trecho do anúncio.' : 'Confira o valor com o fornecedor.';
  });
  details.append(text('summary', 'Ler preço do anúncio aqui'), label, button, output);
  return details;
}

function render(sources, listings, retail, openComparison) {
  const terms = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
  const searchedProduct = readListing(query.value).keywords[0];
  const matching = sources.flatMap(source => {
    const ads = listings.filter(ad => ad.sourceId === source.id);
    const rows = retail.filter(row => row.sourceId === source.id);
    return ads.length && channel.value !== 'observed'
      ? ads.map(ad => ({source, ad, rows: []})) : [{source, ad: null, rows}];
  }).map(({source, ad, rows}) => {
    const searchable = normalize([source.name, source.city, ...source.products, ad?.title, ...(ad?.keywords ?? [])].join(' '));
    const acrossRows = terms.length ? rows.filter(row => {
      const description = searchable + ' ' + normalize(row.product + ' ' + row.title);
      return terms.every(term => description.includes(term));
    }) : rows;
    const productTokens = terms.some(term => rows.some(row => normalize(row.product + ' ' + row.title).includes(term))
      && !normalize(source.name + ' ' + source.city).includes(term));
    return {source, ad, rows: acrossRows, productTokens, matches: terms.every(term => searchable.includes(term)) || acrossRows.length > 0};
  }).filter(({source, ad, rows, matches}) => {
    return (!city.value || source.city === city.value)
      && (!channel.value || (channel.value === 'observed' ? rows.length > 0
        : (ad ? ad.price ? 'published' : 'contact' : source.channel) === channel.value))
      && (supplierKind === 'all' || (supplierKind === 'producer' ? isProducer(source) : !isProducer(source)))
      && (!savedOnly || saved.has(source.id))
      && matches;
  });
  matching.sort((a, b) => Number(isProducer(b.source)) - Number(isProducer(a.source))
    || Number(Boolean(b.ad?.price || b.rows.length)) - Number(Boolean(a.ad?.price || a.rows.length)));
  const count = new Set(matching.map(item => item.source.id)).size;
  status.textContent = `${count} ${count === 1 ? 'fornecedor encontrado' : 'fornecedores encontrados'}`;
  results.replaceChildren();
  results.setAttribute('aria-busy', 'false');
  const empty = document.getElementById('empty-state');
  empty.hidden = matching.length > 0;
  empty.querySelector('h3').textContent = savedOnly && !saved.size ? 'Seus fornecedores favoritos ficam aqui.' : 'Nenhum fornecedor por aqui ainda.';
  empty.querySelector('p').textContent = savedOnly && !saved.size ? 'Toque no coração de um fornecedor para encontrá-lo de novo com facilidade. Os salvos ficam neste navegador.' : 'Experimente outro produto ou amplie a busca para toda a região.';
  const active = Boolean(query.value || city.value || channel.value || supplierKind !== 'all' || savedOnly);
  document.getElementById('clear-filters').hidden = !active;
  document.getElementById('filter-summary').textContent = active
    ? [query.value.trim() && 'Busca: ' + query.value.trim(), city.value || 'Toda a região', savedOnly && 'Seus salvos'].filter(Boolean).join(' · ')
    : 'Produtores primeiro. Converse e combine a compra diretamente.';
  for (const chip of document.querySelectorAll('[data-query]')) chip.setAttribute('aria-pressed', String(normalize(query.value.trim()) === chip.dataset.query));
  for (const tab of document.querySelectorAll('[data-kind]')) tab.setAttribute('aria-pressed', String(supplierKind === tab.dataset.kind));
  updateSavedCount();
  document.getElementById('commerce-price-note').hidden = !matching.some(result => result.rows.length);
  for (const {source, ad, rows, productTokens} of matching) {
    const url = httpsUrl(ad?.sourceUrl ?? source.url);
    if (!url) continue;
    const card = text('article', '', 'quote commerce-card');
    const badge = text('p', ad ? (ad.price ? 'Preço do anúncio' : 'Sob consulta')
      : rows.length ? 'Preço registrado em loja' : channels[source.channel], 'source-badge');
    const location = text('p', source.city + ' · ' + (isProducer(source) ? 'Produtor local' : source.type), 'supplier-location');
    const contact = httpsUrl(ad?.contactUrl ?? source.contactUrl);
    const originalContact = url.hostname === 'www.mfrural.com.br';
    const hasContact = Boolean(contact || originalContact || source.channel === 'contact');
    const link = sourceLink(hasContact ? (originalContact && !contact ? 'Ver contato no anúncio' : 'Falar com fornecedor') : source.channel === 'catalog' ? 'Explorar catálogo' : 'Ver fornecedor e preços', (contact || url).href, 'button contact-primary');
    const product = source.products.find(name => searchedProduct && readListing(name).keywords.includes(searchedProduct))
      ?? source.products[0];
    const primaryKey = ad ? listingItemKey(ad) : rows.length ? retailItemKey(rows[0]) : sourceItemKey(source.id, product);
    const compare = productTrigger('Ver detalhes e comparar', primaryKey, openComparison);
    const footer = text('div', '', 'commerce-actions');
    footer.append(link);
    const secondary = text('div', '', 'secondary-actions');
    secondary.append(compare);
    if (contact && contact.href !== url.href) secondary.append(sourceLink('Ver fonte', url.href, 'commerce-compare'));
    footer.append(secondary);
    const headline = text('h3', source.name);
    const identity = text('div', '', 'supplier-identity');
    const initials = source.name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('');
    const avatar = text('span', initials, 'supplier-avatar' + (isProducer(source) ? '' : ' store'));
    avatar.setAttribute('aria-hidden', 'true');
    const nameBlock = text('div', '');
    nameBlock.append(headline, location);
    identity.append(avatar, nameBlock);
    card.append(identity, saveButton(source), badge);
    if (ad) {
      card.append(productTrigger(ad.title, primaryKey, openComparison));
      if (ad.price) card.append(text('p', priceLabel(ad.price), 'price'));
      if (ad.minimum) card.append(text('p', 'Pedido mínimo ' + ad.minimum));
      card.append(text('p', 'Consultado em ' + new Date(ad.observedAt).toLocaleString('pt-BR', {timeZone: 'America/Sao_Paulo'}), 'muted'));
    } else {
      const products = text('div', '', 'source-products');
      if (!rows.length) {
        products.append(...source.products.map(name => productTrigger(name, sourceItemKey(source.id, name), openComparison)));
      }
      card.append(rows.length ? priceRows(rows, productTokens, openComparison) : products);
      if (!rows.length) card.append(text('p', source.channel === 'published' ? 'Consulte o preço atualizado no anúncio.' : 'Preço e disponibilidade sob consulta.', 'supplier-price-note'));
    }
    card.append(footer);
    if (!ad && !rows.length && source.channel === 'published') card.append(announcementReader(source));
    results.append(card);
  }
}

try {
  const [response, listings, retail] = await Promise.all([fetch('data/comercio-local.json'), loadListings(), loadRetail()]);
  if (!response.ok) throw new Error('Catálogo indisponível.');
  const data = await response.json();
  if (data.kind !== 'local_commerce_directory' || !Array.isArray(data.sources)) throw new Error('Catálogo inválido.');
  for (const municipality of [...new Set(data.sources.map(source => source.city))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    city.add(new Option(municipality, municipality));
  }
  const openComparison = setupProductComparison(data.sources, listings, retail);
  const refresh = () => render(data.sources, listings, retail, openComparison);
  refreshDirectory = refresh;
  saved = new Set([...saved].filter(id => data.sources.some(source => source.id === id)));
  const params = new URLSearchParams(location.search);
  query.value = params.get('q') || '';
  if ([...city.options].some(option => option.value === params.get('cidade'))) city.value = params.get('cidade');
  query.addEventListener('input', refresh);
  city.addEventListener('change', refresh);
  channel.addEventListener('change', refresh);
  const scrollToResults = () => document.getElementById('fornecedores').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
  document.getElementById('search-form').addEventListener('submit', event => { event.preventDefault(); refresh(); scrollToResults(); });
  for (const chip of document.querySelectorAll('[data-query]')) chip.addEventListener('click', () => { query.value = chip.dataset.query; refresh(); });
  for (const tab of document.querySelectorAll('[data-kind]')) tab.addEventListener('click', () => { supplierKind = tab.dataset.kind; refresh(); });
  document.getElementById('saved-toggle').addEventListener('click', () => { savedOnly = !savedOnly; refresh(); scrollToResults(); });
  function clearFilters() { query.value = ''; city.value = ''; channel.value = ''; supplierKind = 'all'; savedOnly = false; refresh(); query.focus({preventScroll:true}); }
  document.getElementById('clear-filters').addEventListener('click', clearFilters);
  document.getElementById('empty-reset').addEventListener('click', clearFilters);
  document.getElementById('commerce-date').textContent =
    'Fontes consultadas em ' + data.checkedOn.split('-').reverse().join('/') + '. Contatos abrem o canal público do fornecedor. Salvos ficam neste navegador.';
  refresh();
} catch {
  status.textContent = 'Não foi possível carregar os fornecedores. Atualize a página para tentar novamente.';
  results.setAttribute('aria-busy', 'false');
}

