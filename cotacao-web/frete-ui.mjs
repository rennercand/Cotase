const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const cepPattern = /^[0-9]{5}-?[0-9]{3}$/;
const viaCepBase = 'https://viacep.com.br/ws/';
const states = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function formatAddress(address) {
  const municipality = [address.localidade, address.uf].filter(Boolean).join(' - ');
  return [address.logradouro, address.complemento, address.bairro, municipality].filter(Boolean).join(' · ');
}

async function viaCep(path, signal) {
  const response = await fetch(viaCepBase + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error('ViaCEP indisponível.');
  return response.json();
}

const notFound = address => address.erro === true || address.erro === 'true';
let quoteController;
const quoteForm = byId('freight');
const quoteStatus = byId('freight-status');
const quoteResults = byId('freight-results');
const quoteButton = byId('quote-button');
const cargoType = byId('cargo-type');
const publicPreview = document.documentElement.hasAttribute('data-public-preview');

function updateCargo() {
  const standard = cargoType.value === 'standard';
  const restricted = cargoType.value === 'restricted';
  const showPackageForm = standard && !publicPreview;
  const packageFields = byId('package-fields');
  packageFields.hidden = !showPackageForm;
  packageFields.disabled = !showPackageForm;
  quoteButton.hidden = !showPackageForm;
  byId('shipping-alternatives').hidden = !standard;
  byId('cargo-status').textContent = restricted
    ? 'O Melhor Envio restringe esses produtos. Confirme a entrega com o produtor ou consulte transporte especializado.'
    : standard && publicPreview
      ? 'Nesta prévia pública, a cotação de mercadorias compatíveis é feita nas calculadoras abaixo.'
      : '';
}
updateCargo();
cargoType.addEventListener('change', updateCargo);

function invalidateQuote() {
  quoteController?.abort();
  quoteController = undefined;
  quoteButton.disabled = false;
  quoteStatus.textContent = '';
  quoteResults.replaceChildren();
}
quoteForm.addEventListener('input', invalidateQuote);

for (const button of document.querySelectorAll('[data-lookup]')) {
  const input = byId(button.dataset.lookup);
  const status = byId(input.id + '-address');
  let controller;
  input.addEventListener('input', () => {
    controller?.abort();
    controller = undefined;
    status.textContent = '';
    button.disabled = false;
  });
  button.addEventListener('click', async () => {
    if (!input.reportValidity()) return;
    const request = new AbortController();
    controller = request;
    button.disabled = true;
    status.textContent = 'Consultando o ViaCEP…';
    try {
      const data = await viaCep(input.value.replace('-', '') + '/json/', request.signal);
      if (controller !== request) return;
      if (notFound(data)) {
        status.textContent = 'CEP não encontrado. Confira o número ou busque pelo endereço.';
      } else if (cepPattern.test(data.cep) && data.localidade) {
        status.textContent = formatAddress(data);
      } else {
        throw new Error('Resposta de CEP inválida.');
      }
    } catch {
      if (controller === request) status.textContent = 'Não foi possível consultar o CEP agora.';
    } finally {
      if (controller === request) button.disabled = false;
    }
  });
}

const addressForm = byId('address-form');
const addressStatus = byId('address-status');
const addressResults = byId('address-results');
const addressButton = byId('address-button');
let addressController;

addressForm.addEventListener('input', () => {
  addressController?.abort();
  addressController = undefined;
  addressButton.disabled = false;
  addressStatus.textContent = '';
  addressResults.replaceChildren();
});

addressForm.addEventListener('submit', async event => {
  event.preventDefault();
  const uf = byId('address-state').value.trim().toUpperCase();
  const city = byId('address-city').value.trim();
  const street = byId('address-street').value.trim();
  addressResults.replaceChildren();
  if (!states.has(uf) || city.length < 3 || street.length < 3 || /[\\/]/.test(city + street)) {
    addressStatus.textContent = 'Informe uma UF válida e pelo menos 3 caracteres na cidade e no logradouro.';
    return;
  }
  const request = new AbortController();
  addressController?.abort();
  addressController = request;
  addressButton.disabled = true;
  addressStatus.textContent = 'Buscando endereços…';
  try {
    const path = [uf, city, street, 'json'].map(encodeURIComponent).join('/') + '/';
    const data = await viaCep(path, request.signal);
    if (addressController !== request) return;
    if (!Array.isArray(data)) throw new Error('Resposta de busca inválida.');
    const addresses = data.filter(item => item && cepPattern.test(item.cep) && item.localidade);
    addressStatus.textContent = addresses.length
      ? addresses.length + ' resultado(s). Escolha o CEP para a origem ou o destino.'
      : 'Nenhum CEP encontrado. Confira a cidade e tente parte do nome da rua.';
    for (const address of addresses) {
      const row = node('li');
      const actions = node('div', '', 'freight-actions');
      for (const [id, label] of [['origin', 'Usar na origem'], ['destination', 'Usar no destino']]) {
        const choose = node('button', label);
        choose.type = 'button';
        choose.addEventListener('click', () => {
          const input = byId(id);
          input.value = address.cep;
          input.dispatchEvent(new Event('input', {bubbles: true}));
          byId(id + '-address').textContent = formatAddress(address);
          input.focus();
        });
        actions.append(choose);
      }
      row.append(node('strong', address.cep), node('p', formatAddress(address)), actions);
      addressResults.append(row);
    }
  } catch {
    if (addressController === request) addressStatus.textContent = 'Não foi possível buscar no ViaCEP agora.';
  } finally {
    if (addressController === request) addressButton.disabled = false;
  }
});

const numericValue = field => byId('package-' + field).valueAsNumber;
quoteForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (publicPreview || cargoType.value !== 'standard') return;
  invalidateQuote();
  const request = new AbortController();
  quoteController = request;
  quoteButton.disabled = true;
  quoteStatus.textContent = 'Consultando transportadoras…';
  const payload = {
    cargoType: cargoType.value,
    originCep: byId('origin').value,
    destinationCep: byId('destination').value,
    count: numericValue('count'),
    weight: numericValue('weight'),
    length: numericValue('length'),
    width: numericValue('width'),
    height: numericValue('height'),
    valueCents: Math.round(numericValue('value') * 100),
  };
  try {
    const response = await fetch('/api/fretes', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)]),
    });
    const data = await response.json();
    if (quoteController !== request) return;
    if (!response.ok && typeof data.error === 'string') {
      quoteStatus.textContent = data.error + ' Você pode consultar uma das calculadoras abaixo.';
      return;
    }
    if (!response.ok || data.provider !== 'Melhor Envio' || !Array.isArray(data.quotes)) {
      throw new Error('Resposta de cotação inválida.');
    }
    quoteStatus.textContent = data.quotes.length
      ? `Melhor Envio · ${payload.originCep} → ${payload.destinationCep} · ${payload.count} volume(s) · estimativa em ${new Date(data.quotedAt).toLocaleString('pt-BR')}`
      : 'O Melhor Envio não retornou serviços para todos os volumes desta remessa.';
    for (const quote of data.quotes) {
      const card = node('article', '', 'quote');
      const days = quote.businessDays;
      const time = days === 0 ? 'Entrega estimada no mesmo dia' : days + (days === 1 ? ' dia útil' : ' dias úteis');
      card.append(node('h3', quote.carrier), node('p', quote.service), node('p', money.format(quote.priceCents / 100), 'price'), node('p', time));
      quoteResults.append(card);
    }
  } catch {
    if (quoteController === request) quoteStatus.textContent = 'Cotação automática indisponível. Use uma das calculadoras abaixo.';
  } finally {
    if (quoteController === request) quoteButton.disabled = false;
  }
});

const origin = new URLSearchParams(window.location.search).get('origem');
if (origin && cepPattern.test(origin)) byId('origin').value = origin;
