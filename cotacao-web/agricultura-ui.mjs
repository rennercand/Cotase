const money = new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 4,
});
const quantity = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 4});
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dateLabel = value => value.split('-').reverse().join('/');
const knownSuppliers = ['COOPPHIR', 'COOPRAFI', 'COMAPRE'];

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function sourceLink(row, label) {
  const link = node('a', label);
  const url = new URL(row.sourceUrl);
  if (url.origin !== 'https://pncp.gov.br') throw new Error('Fonte inválida.');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function displaySupplier(row) {
  const acronym = knownSuppliers.find(name => row.supplier.includes(name));
  if (acronym) return acronym;
  if (row.supplier !== row.supplier.toLocaleUpperCase('pt-BR')) return row.supplier;
  return row.supplier.split(' ').map((word, index) => {
    const lower = word.toLocaleLowerCase('pt-BR');
    return index > 0 && ['de', 'da', 'do', 'das', 'dos', 'e'].includes(lower)
      ? lower : lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
  }).join(' ');
}

function showTable(snapshot, body) {
  const search = document.getElementById('family-query');
  const city = document.getElementById('family-city');
  const more = document.getElementById('family-more');
  const status = document.getElementById('family-table-status');
  const pageSize = 20;
  let limit = pageSize;
  for (const municipality of [...new Set(snapshot.records.map(row => row.buyerCity))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    city.add(new Option(municipality, municipality));
  }
  function render() {
    const term = normalize(search.value.trim());
    const matches = snapshot.records.filter(row =>
      (!city.value || row.buyerCity === city.value)
      && normalize(row.product + ' ' + row.supplier).includes(term));
    const visible = matches.slice(0, limit);
    body.replaceChildren();
    for (const row of visible) {
      const tr = node('tr');
      const product = node('th', row.product);
      product.scope = 'row';
      const supplier = node('td', displaySupplier(row));
      supplier.title = row.supplier;
      const source = node('td');
      source.append(sourceLink(row, 'PNCP ↗'));
      const details = [supplier, node('td', money.format(Number(row.price)) + ' / ' + row.unit),
        node('td', quantity.format(Number(row.quantity)) + ' ' + row.unit),
        node('td', dateLabel(row.awardedOn)), node('td', row.buyerCity)];
      const labels = ['Fornecedor', 'Preço por unidade', 'Quantidade', 'Homologação', 'Município comprador'];
      details.forEach((cell, index) => { cell.dataset.label = labels[index]; });
      tr.append(product, ...details, source);
      body.append(tr);
    }
    status.textContent = matches.length
      ? `${visible.length} de ${matches.length} resultados · consulta até ${dateLabel(snapshot.through)}`
      : 'Nenhum resultado para os filtros selecionados.';
    more.hidden = visible.length === matches.length;
  }
  more.addEventListener('click', () => { limit += pageSize; render(); });
  for (const [field, event] of [[search, 'input'], [city, 'change']]) {
    field.addEventListener(event, () => { limit = pageSize; render(); });
  }
  render();
}

const table = document.getElementById('family-table-rows');
try {
  const response = await fetch('data/agricultura-familiar.json');
  if (!response.ok) throw new Error('Falha ao carregar o PNCP.');
  const snapshot = await response.json();
  if (snapshot.kind !== 'public_procurement' || !Array.isArray(snapshot.records)) throw new Error('Dados inválidos.');
  showTable(snapshot, table);
} catch {
  document.getElementById('family-table-status').textContent = 'Não foi possível carregar o histórico de compras públicas.';
}
