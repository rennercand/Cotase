const products = [
  'Abacate', 'Abacaxi', 'Abóbora', 'Abobrinha', 'Acelga', 'Agrião', 'Alcachofra', 'Alface',
  'Alho-poró', 'Alho', 'Banana', 'Batata-doce', 'Batata', 'Berinjela', 'Beterraba', 'Brócolis',
  'Cebola', 'Cenoura', 'Cesta orgânica', 'Chuchu', 'Shiitake', 'Cogumelo', 'Couve-flor', 'Couve',
  'Espinafre', 'Gengibre', 'Goiaba', 'Laranja', 'Limão', 'Maçã', 'Mamão', 'Mandioca', 'Manga',
  'Maracujá', 'Melancia', 'Milho', 'Morango', 'Ovo', 'Pepino', 'Pimentão', 'Quiabo', 'Repolho',
  'Rúcula', 'Tomate', 'Uva',
];
const units = {
  kg: 'kg', quilo: 'kg', quilograma: 'kg', g: 'g', grama: 'g', un: 'unidade',
  und: 'unidade', unidade: 'unidade', cx: 'caixa', caixa: 'caixa', bandeja: 'bandeja',
  maco: 'maço', duzia: 'dúzia', pacote: 'pacote', saco: 'saco',
  litro: 'litro', l: 'litro', ml: 'ml', cento: 'cento', tonelada: 'tonelada',
};
const unitPattern = Object.keys(units).sort((a, b) => b.length - a.length).join('|');
export const money = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
export const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const brazilDate = () => new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Sao_Paulo'}).format(new Date());

export function httpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch {
    // Campo opcional ou URL inválida.
  }
  return null;
}

export async function loadListings() {
  try {
    const response = await fetch('data/anuncios.json');
    if (!response.ok) return [];
    const data = await response.json();
    const now = Date.now();
    const today = brazilDate();
    return data.schemaVersion === 1 && Array.isArray(data.records) ? data.records.filter(row => {
      const age = now - Date.parse(row.observedAt);
      return age >= 0 && age < 48 * 60 * 60 * 1000 && (!row.validUntil || row.validUntil >= today)
        && httpsUrl(row.sourceUrl) && httpsUrl(row.contactUrl);
    }) : [];
  } catch {
    return [];
  }
}

export function priceLabel(price) {
  return (price.from ? 'A partir de ' : '') + money.format(price.cents / 100)
    + (price.unit ? ' / ' + price.unit : ' · unidade não informada');
}

export function readListing(value) {
  let searchable = normalize(value);
  const text = searchable.replace(/[^\S\n]+/g, ' ');
  searchable = searchable.replace(/[-\s]+/g, ' ');
  const keywords = products.filter(product => {
    const pattern = new RegExp('\\b' + normalize(product).replace(/[- ]/g, 's? ') + '(?:es|s)?\\b', 'g');
    if (!pattern.test(searchable)) return false;
    searchable = searchable.replace(pattern, ' ');
    return true;
  });
  const minimum = text.match(new RegExp(
    '\\b(?:pedido minimo|minimo de compra|quantidade minima|compra minima)[: ]+(?:de )?([1-9][0-9]{0,6})\\s*('
      + unitPattern + ')(?:s)?\\b',
  ));
  const prices = [];
  const weights = new Set(Array.from(text.matchAll(/\b(?:caixa|bandeja|pacote|saco)\s+(?:com|de)\s+(\d+(?:,\d{1,3})?)\s*(kg|g)\b/g),
    match => Number(match[1].replace(',', '.')) / (match[2] === 'g' ? 1000 : 1)));
  const size = weights.size === 1 ? weights.values().next().value : 0;
  const packageKg = size > 0 && size <= 1000 ? size : null;
  for (const line of text.split(/[\n;]+/)) {
    for (const match of line.matchAll(/r\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?(?![\d.,])/g)) {
      const before = line.slice(0, match.index);
      const after = line.slice(match.index + match[0].length);
      if (/\b(?:frete|entrega|taxa|sinal|parcela|cupom|desconto|economize)\s*(?:de\s*)?[:=]?\s*$/.test(before)
          || /\bde\s*$/.test(before) && /^\s+por\s+r\$/.test(after)) continue;
      if (/\b\d+\s*x\s*(?:de\s*)?$/.test(before) || /^\s*de\s+desconto\b/.test(after)
          || /\b(?:pedido|compra) minimo\b/.test(before)) continue;
      const cents = Number(match[1].replaceAll('.', '')) * 100 + Number(match[2] || 0);
      if (!Number.isSafeInteger(cents) || cents <= 0) continue;
      const unit = after.match(new RegExp('^\\s*(?:/\\s*|(?:por|a|o|cada)\\s+)?(' + unitPattern + ')(?:s)?\\b'));
      const from = /\ba partir de\s*$/.test(before);
      prices.push({cents, unit: units[unit?.[1]] ?? null, from});
    }
  }
  const unique = new Map(prices.map(price => [JSON.stringify(price), price]));
  for (const [key, price] of unique) {
    if (!price.unit && prices.some(other => other.cents === price.cents && other.unit && other.from === price.from)) unique.delete(key);
  }
  const unavailable = /^\s*(?:esgotado|indisponivel|vendido)\s*[.!]?\s*$/m.test(text);
  const price = !unavailable && unique.size === 1 ? unique.values().next().value : null;
  return {
    keywords, price, packageKg, minimum: minimum ? minimum[1] + ' ' + (minimum[0].endsWith('s') ? minimum[2] + 's' : minimum[2]) : null,
    ambiguous: unique.size > 1,
  };
}
