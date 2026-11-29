const BRAZIL_STATE_CODES = {
  acre: 'AC',
  alagoas: 'AL',
  amapa: 'AP',
  amazonas: 'AM',
  bahia: 'BA',
  ceara: 'CE',
  'distrito federal': 'DF',
  'espirito santo': 'ES',
  goias: 'GO',
  maranhao: 'MA',
  'mato grosso': 'MT',
  'mato grosso do sul': 'MS',
  'minas gerais': 'MG',
  para: 'PA',
  paraiba: 'PB',
  parana: 'PR',
  pernambuco: 'PE',
  piaui: 'PI',
  'rio de janeiro': 'RJ',
  'rio grande do norte': 'RN',
  'rio grande do sul': 'RS',
  rondonia: 'RO',
  roraima: 'RR',
  'santa catarina': 'SC',
  'sao paulo': 'SP',
  sergipe: 'SE',
  tocantins: 'TO',
};

const BRAZIL_REGIONS = new Set([
  'norte',
  'nordeste',
  'centro oeste',
  'sudeste',
  'sul',
  'north',
  'northeast',
  'central west',
  'southeast',
  'south',
]);

const GEOAPIFY_CACHE = new Map();
const BRAZIL_STATE_NAMES_BY_CODE = Object.fromEntries(
  Object.entries(BRAZIL_STATE_CODES).map(([name, code]) => [code, name]),
);
const HOUSE_NUMBER_PATTERN = String.raw`(?:n(?:[º°o.]|[uú]mero)?\s*)?(\d+[a-z]?(?:[-/]\d+[a-z]?)?)`;
const STREET_TYPE_WORDS = new Set([
  'a',
  'as',
  'avenida',
  'av',
  'da',
  'de',
  'das',
  'do',
  'dos',
  'e',
  'estrada',
  'rodovia',
  'r',
  'rua',
]);

function getStreetWords(value) {
  return normalizeText(value)
    .split(' ')
    .filter((word) => word && !STREET_TYPE_WORDS.has(word));
}

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseHouseNumberSegment(value) {
  const match = String(value || '').trim().match(
    new RegExp(`^${HOUSE_NUMBER_PATTERN}(?:\\s*[-–]\\s*(.+))?$`, 'i'),
  );
  return match ? { number: match[1], remainder: match[2] || '' } : null;
}

function parseTrailingHouseNumber(value) {
  const match = String(value || '').trim().match(
    new RegExp(`(?:^|\\s)${HOUSE_NUMBER_PATTERN}\\s*$`, 'i'),
  );
  if (!match) return null;

  return {
    number: match[1],
    street: String(value).trim().slice(0, match.index).trim(),
  };
}

function parseSearchLocation(parts) {
  const context = parts.flatMap((part) => String(part || '').split(','))
    .map((part) => part.trim())
    .filter(Boolean);
  const location = { city: '', state: '', postcode: '' };

  const postcodeIndex = context.findIndex((part) => /^\d{5}-?\d{3}$/.test(part));
  if (postcodeIndex >= 0) {
    location.postcode = context[postcodeIndex].replace('-', '');
    context.splice(postcodeIndex, 1);
  }

  const lastPart = context[context.length - 1] || '';
  const stateSuffix = lastPart.match(/^(.*?)\s*(?:[-/]\s*|,\s*)([a-z]{2})$/i);
  const standaloneStateCode = /^[a-z]{2}$/i.test(lastPart)
    ? lastPart.toUpperCase()
    : '';
  const stateCode = stateSuffix
    ? stateSuffix[2].toUpperCase()
    : standaloneStateCode;

  if (stateCode && BRAZIL_STATE_NAMES_BY_CODE[stateCode]) {
    location.state = BRAZIL_STATE_NAMES_BY_CODE[stateCode];
    if (stateSuffix?.[1].trim()) {
      location.city = stateSuffix[1].trim();
      context.pop();
    } else {
      context.pop();
      location.city = context.pop() || '';
    }
  } else {
    location.city = context.pop() || '';
  }

  return location;
}

export function parseAddressSearchQuery(query) {
  const parts = String(query || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  let street = '';
  let houseNumber = null;
  let locationParts = [];

  if (parts.length > 1) {
    const numberPart = parseHouseNumberSegment(parts[1]);
    if (numberPart) {
      street = parts[0];
      houseNumber = numberPart.number;
      locationParts = [numberPart.remainder, ...parts.slice(2)];
    }
  }

  if (!houseNumber) {
    const firstPartNumber = parseTrailingHouseNumber(parts[0] || query);
    if (firstPartNumber) {
      street = firstPartNumber.street;
      houseNumber = firstPartNumber.number;
      locationParts = parts.slice(1);
    }
  }

  if (!street || !getStreetWords(street).length || !houseNumber) {
    throw new Error('Informe o endereço com rua e número, por exemplo: Rua Tito, 54, São Paulo - SP.');
  }

  const location = parseSearchLocation(locationParts);
  if (!location.city && !location.postcode) {
    throw new Error('Inclua a cidade/UF ou o CEP para localizar o número correto.');
  }

  return { street, houseNumber, ...location };
}

function getGeoapifyCity(result) {
  return (
    result.city ||
    result.town ||
    result.village ||
    result.municipality ||
    result.locality ||
    result.county ||
    ''
  );
}

function getGeoapifyStateCode(result) {
  const stateCode = String(result.state_code || '').split('-').pop().toUpperCase();
  return (
    BRAZIL_STATE_CODES[normalizeText(result.state)] ||
    BRAZIL_STATE_CODES[normalizeText(result.state_district)] ||
    BRAZIL_STATE_CODES[normalizeText(result.county)] ||
    (/^[A-Z]{2}$/.test(stateCode) ? stateCode : '')
  );
}

function isLocalDevelopmentHost() {
  if (typeof window === 'undefined') return false;

  const hostname = window.location.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.localhost')
  ) {
    return true;
  }

  const octets = hostname.split('.').map(Number);
  if (
    octets.length !== 4 ||
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return false;
  }

  return (
    octets[0] === 10 ||
    (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
  );
}

function matchesSearchLocation(result, query) {
  if (
    query.city &&
    normalizeText(getGeoapifyCity(result)) !== normalizeText(query.city)
  ) {
    return false;
  }

  const requestedStateCode =
    BRAZIL_STATE_CODES[normalizeText(query.state)] ||
    (/^[A-Z]{2}$/i.test(query.state) ? query.state.toUpperCase() : '');
  const resultStateCode = getGeoapifyStateCode(result);
  if (
    requestedStateCode &&
    resultStateCode &&
    requestedStateCode !== resultStateCode
  ) {
    return false;
  }

  if (
    query.postcode &&
    String(result.postcode || '').replace(/\D/g, '') !== query.postcode
  ) {
    return false;
  }

  return true;
}

function getApiKey(platform) {
  const useMobileApiKey = platform !== 'web' || isLocalDevelopmentHost();
  const apiKey =
    useMobileApiKey
      ? process.env.EXPO_PUBLIC_GEOAPIFY_MOBILE_API_KEY
      : process.env.EXPO_PUBLIC_GEOAPIFY_WEB_API_KEY;

  if (!apiKey?.trim()) {
    const variableName =
      useMobileApiKey
        ? 'EXPO_PUBLIC_GEOAPIFY_MOBILE_API_KEY'
        : 'EXPO_PUBLIC_GEOAPIFY_WEB_API_KEY';
    throw new Error(`Configure ${variableName} para usar a busca de endereços.`);
  }

  return apiKey.trim();
}

function mapGeoapifyAddress(result, fallbackQuery = '') {
  const latitude = Number(result.lat);
  const longitude = Number(result.lon);
  const street = result.street || '';
  const stateName = result.state || '';
  const stateCodeFromName = getGeoapifyStateCode(result);
  const placeName =
    street && result.name && normalizeText(result.name) !== normalizeText(street)
      ? result.name
      : '';

  return {
    id: `geoapify-${result.place_id || `${latitude}-${longitude}`}`,
    placeName,
    street: street || result.name || fallbackQuery,
    number: result.housenumber || '',
    neighborhood:
      result.suburb ||
      result.neighbourhood ||
      result.neighborhood ||
      result.district ||
      result.quarter ||
      result.city_district ||
      '',
    city: getGeoapifyCity(result),
    state: stateCodeFromName ||
      (BRAZIL_REGIONS.has(normalizeText(stateName)) ? '' : stateName),
    postalCode: result.postcode || '',
    reference: '',
    coordinates: { latitude, longitude },
  };
}

function deduplicateAddresses(addresses) {
  const unique = [];
  const addressKeys = new Set();
  const resultIds = new Set();

  addresses.forEach((address) => {
    if (resultIds.has(address.id)) return;
    resultIds.add(address.id);

    const key = [
      address.placeName,
      address.street,
      address.number,
      address.neighborhood,
      address.city,
      address.state,
    ]
      .map((part) => normalizeText(part))
      .join('|');
    if (addressKeys.has(key)) return;

    const nearbyDuplicate = unique.some((existing) => {
      if (
        normalizeText(existing.placeName) !== normalizeText(address.placeName) ||
        normalizeText(existing.street) !== normalizeText(address.street) ||
        normalizeText(existing.number) !== normalizeText(address.number)
      ) {
        return false;
      }

      const latitudeDelta =
        (existing.coordinates.latitude - address.coordinates.latitude) * 111320;
      const longitudeScale = Math.cos((address.coordinates.latitude * Math.PI) / 180);
      const longitudeDelta =
        (existing.coordinates.longitude - address.coordinates.longitude) *
        111320 *
        longitudeScale;
      return Math.hypot(latitudeDelta, longitudeDelta) < 30;
    });
    if (nearbyDuplicate) return;

    addressKeys.add(key);
    unique.push(address);
  });

  return unique;
}

async function requestGeoapify(url, action) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      'A Geoapify recusou a chave. Confira se ela tem acesso à Geocoding API e se o domínio deste app está autorizado.',
    );
  }
  if (response.status === 429) {
    throw new Error('O limite de buscas da Geoapify foi atingido. Tente novamente mais tarde.');
  }
  if (!response.ok) {
    throw new Error(`${action} falhou (${response.status}).`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.results)) {
    throw new Error('A resposta da Geoapify está em um formato inválido.');
  }
  return data.results;
}

function getExactGeoapifyAddresses(results, query) {
  const normalizedStreetWords = getStreetWords(query.street);
  return results
    .filter((result) => String(result.country_code || '').toLowerCase() === 'br')
    .filter((result) =>
      normalizeText(result.housenumber) === normalizeText(query.houseNumber),
    )
    .filter((result) =>
      ['full_match', 'inner_part'].includes(result.rank?.match_type) &&
      Number(result.rank.confidence_building_level) >= 0.8 - Number.EPSILON,
    )
    .filter((result) => matchesSearchLocation(result, query))
    .filter((result) => {
      const resultStreetWords = getStreetWords(result.street);
      return resultStreetWords.length === normalizedStreetWords.length &&
        normalizedStreetWords.every((word, index) => resultStreetWords[index] === word);
    })
    .sort((first, second) =>
      Number(second.result_type === 'building') -
      Number(first.result_type === 'building'),
    )
    .map((result) => mapGeoapifyAddress(result, query.street))
    .filter(
      (address) =>
        Number.isFinite(address.coordinates.latitude) &&
        Number.isFinite(address.coordinates.longitude),
    );
}

export async function searchGeoapifyAddresses(query, platform) {
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  if (GEOAPIFY_CACHE.has(normalizedQuery)) {
    return GEOAPIFY_CACHE.get(normalizedQuery);
  }

  const parsedQuery = parseAddressSearchQuery(query);
  const apiKey = getApiKey(platform);
  const baseParams = new URLSearchParams({
    apiKey,
    filter: 'countrycode:br',
    format: 'json',
    lang: 'pt',
    limit: '5',
  });
  const structuredParams = new URLSearchParams(baseParams);
  structuredParams.set('street', parsedQuery.street);
  structuredParams.set('housenumber', parsedQuery.houseNumber);
  if (parsedQuery.state) {
    structuredParams.set(
      'state',
      BRAZIL_STATE_CODES[normalizeText(parsedQuery.state)] || parsedQuery.state,
    );
  }
  if (parsedQuery.city) structuredParams.set('city', parsedQuery.city);
  if (parsedQuery.postcode) structuredParams.set('postcode', parsedQuery.postcode);

  const textParams = new URLSearchParams(baseParams);
  textParams.set(
    'text',
    [
      [parsedQuery.street, parsedQuery.houseNumber].filter(Boolean).join(' '),
      parsedQuery.city,
      parsedQuery.state,
      parsedQuery.postcode,
      'Brasil',
    ]
      .filter(Boolean)
      .join(', '),
  );

  for (const params of [structuredParams, textParams]) {
    const results = await requestGeoapify(
      `https://api.geoapify.com/v1/geocode/search?${params.toString()}`,
      'A busca de endereços',
    );
    const [uniqueAddress] = deduplicateAddresses(
      getExactGeoapifyAddresses(results, parsedQuery),
    );
    if (uniqueAddress) {
      const suggestions = [uniqueAddress];
      GEOAPIFY_CACHE.set(normalizedQuery, suggestions);
      return suggestions;
    }
  }

  GEOAPIFY_CACHE.set(normalizedQuery, []);
  return [];
}

export async function reverseGeoapifyAddress(coordinates, platform) {
  const params = new URLSearchParams({
    apiKey: getApiKey(platform),
    format: 'json',
    lang: 'pt',
    lat: String(coordinates.latitude),
    lon: String(coordinates.longitude),
  });
  const [result] = await requestGeoapify(
    `https://api.geoapify.com/v1/geocode/reverse?${params.toString()}`,
    'A confirmação do endereço',
  );

  return String(result?.country_code || '').toLowerCase() === 'br'
    ? mapGeoapifyAddress(result)
    : null;
}
