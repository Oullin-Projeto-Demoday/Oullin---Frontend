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

const PHOTON_SEARCH_CACHE = new Map();
const PHOTON_ADDRESS_CACHE = new Map();
const PHOTON_REVERSE_CACHE = new Map();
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

function getPhotonCity(result) {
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

function getPhotonStateCode(result) {
  const stateCode = String(result.statecode || result.state_code || '')
    .split('-')
    .pop()
    .toUpperCase();
  return (
    BRAZIL_STATE_CODES[normalizeText(result.state)] ||
    (/^[A-Z]{2}$/.test(stateCode) ? stateCode : '')
  );
}

function matchesSearchLocation(result, query) {
  if (
    query.city &&
    normalizeText(getPhotonCity(result)) !== normalizeText(query.city)
  ) {
    return false;
  }

  const requestedStateCode =
    BRAZIL_STATE_CODES[normalizeText(query.state)] ||
    (/^[A-Z]{2}$/i.test(query.state) ? query.state.toUpperCase() : '');
  const resultStateCode = getPhotonStateCode(result);
  if (
    requestedStateCode &&
    resultStateCode &&
    requestedStateCode !== resultStateCode
  ) {
    return false;
  }

  if (query.postcode) {
    const resultPostcode = String(result.postcode || '').replace(/\D/g, '');
    if (resultPostcode && resultPostcode !== query.postcode) return false;
    if (!resultPostcode && !query.city && !query.state) return false;
  }

  return true;
}

function mapPhotonAddress(feature, fallbackQuery = '') {
  const properties = feature.properties || {};
  const [longitudeValue, latitudeValue] = feature.geometry?.coordinates || [];
  const latitude = Number(latitudeValue);
  const longitude = Number(longitudeValue);
  const street = properties.street || '';
  const stateName = properties.state || '';
  const stateCodeFromName = getPhotonStateCode(properties);
  const placeName =
    street &&
    properties.name &&
    normalizeText(properties.name) !== normalizeText(street)
      ? properties.name
      : '';
  const featureId = properties.osm_id
    ? `${properties.osm_type || 'feature'}-${properties.osm_id}`
    : `${latitude}-${longitude}`;

  return {
    id: `photon-${featureId}`,
    placeName,
    street: street || properties.name || fallbackQuery,
    number: properties.housenumber || '',
    neighborhood:
      properties.suburb ||
      properties.neighbourhood ||
      properties.district ||
      properties.locality ||
      '',
    city: getPhotonCity(properties),
    state: stateCodeFromName ||
      (BRAZIL_REGIONS.has(normalizeText(stateName)) ? '' : stateName),
    postalCode: properties.postcode || '',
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

async function requestPhoton(url, action) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (response.status === 429) {
    throw new Error(
      'O serviço de busca está temporariamente limitado. Aguarde e tente novamente.',
    );
  }
  if (!response.ok) {
    throw new Error(`${action} respondeu com o status (${response.status}).`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.features)) {
    throw new Error('A resposta do serviço de busca está em um formato inválido.');
  }
  return data.features;
}

async function searchPhoton(query, action = 'A busca de endereços') {
  const normalizedQuery = normalizeText(query);
  if (PHOTON_SEARCH_CACHE.has(normalizedQuery)) {
    return PHOTON_SEARCH_CACHE.get(normalizedQuery);
  }

  const params = new URLSearchParams({ q: query, limit: '10' });
  const features = await requestPhoton(
    `https://photon.komoot.io/api/?${params.toString()}`,
    action,
  );
  PHOTON_SEARCH_CACHE.set(normalizedQuery, features);
  return features;
}

function isBrazilianPhotonFeature(feature) {
  return ['br', 'brazil', 'brasil'].includes(
    normalizeText(
      feature.properties?.countrycode ||
        feature.properties?.country_code ||
        feature.properties?.country,
    ),
  );
}

function hasValidPhotonCoordinates(address) {
  return (
    Number.isFinite(address.coordinates.latitude) &&
    Number.isFinite(address.coordinates.longitude)
  );
}

function getExactPhotonAddresses(features, query) {
  const normalizedStreetWords = getStreetWords(query.street);
  return features
    .filter(isBrazilianPhotonFeature)
    .filter((result) =>
      normalizeText(result.properties?.housenumber) ===
      normalizeText(query.houseNumber),
    )
    .filter((result) => matchesSearchLocation(result.properties || {}, query))
    .filter((result) => {
      const resultStreetWords = getStreetWords(
        result.properties?.street || result.properties?.name,
      );
      return resultStreetWords.length === normalizedStreetWords.length &&
        normalizedStreetWords.every((word, index) => resultStreetWords[index] === word);
    })
    .map((feature) => mapPhotonAddress(feature, query.street))
    .filter(hasValidPhotonCoordinates);
}

function getApproximatePhotonAddresses(features, query) {
  const normalizedStreetWords = getStreetWords(query.street);
  return features
    .filter(isBrazilianPhotonFeature)
    .filter((result) => matchesSearchLocation(result.properties || {}, query))
    .filter((result) => !String(result.properties?.housenumber || '').trim())
    .filter((result) => {
      const resultStreetWords = getStreetWords(
        result.properties?.street || result.properties?.name,
      );
      return resultStreetWords.length === normalizedStreetWords.length &&
        normalizedStreetWords.every((word, index) => resultStreetWords[index] === word);
    })
    .map((feature) => ({
      ...mapPhotonAddress(feature, query.street),
      number: '',
      numberNeedsConfirmation: true,
      requestedNumber: query.houseNumber,
    }))
    .filter(hasValidPhotonCoordinates);
}

export async function searchAddresses(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  if (PHOTON_ADDRESS_CACHE.has(normalizedQuery)) {
    return PHOTON_ADDRESS_CACHE.get(normalizedQuery);
  }

  let parsedQuery;
  try {
    parsedQuery = parseAddressSearchQuery(query);
  } catch (error) {
    if (error.message.startsWith('Inclua a cidade/UF')) throw error;

    const features = await searchPhoton(`${query}, Brasil`);
    const suggestions = deduplicateAddresses(
      features
        .filter(isBrazilianPhotonFeature)
        .map((feature) => mapPhotonAddress(feature, query))
        .filter(hasValidPhotonCoordinates),
    ).slice(0, 5);
    PHOTON_ADDRESS_CACHE.set(normalizedQuery, suggestions);
    return suggestions;
  }

  const searchQueries = [
    [
      `${parsedQuery.street} ${parsedQuery.houseNumber}`,
      parsedQuery.city,
      parsedQuery.state,
      parsedQuery.postcode,
      'Brasil',
    ]
      .filter(Boolean)
      .join(', '),
    [
      parsedQuery.street,
      parsedQuery.city,
      parsedQuery.state,
      parsedQuery.postcode,
      'Brasil',
    ]
      .filter(Boolean)
      .join(', '),
  ];

  let approximateAddresses = [];
  for (const searchQuery of searchQueries) {
    const features = await searchPhoton(searchQuery);
    const [uniqueAddress] = deduplicateAddresses(
      getExactPhotonAddresses(features, parsedQuery),
    );
    if (uniqueAddress) {
      const suggestions = [uniqueAddress];
      PHOTON_ADDRESS_CACHE.set(normalizedQuery, suggestions);
      return suggestions;
    }
    if (!approximateAddresses.length) {
      approximateAddresses = getApproximatePhotonAddresses(features, parsedQuery);
    }
  }

  const suggestions = approximateAddresses.slice(0, 3);
  PHOTON_ADDRESS_CACHE.set(normalizedQuery, suggestions);
  return suggestions;
}

export async function reverseGeocodedAddress(coordinates) {
  const cacheKey = `${coordinates.latitude},${coordinates.longitude}`;
  if (PHOTON_REVERSE_CACHE.has(cacheKey)) {
    return PHOTON_REVERSE_CACHE.get(cacheKey);
  }

  const params = new URLSearchParams({
    lat: String(coordinates.latitude),
    lon: String(coordinates.longitude),
    limit: '1',
  });
  const [feature] = await requestPhoton(
    `https://photon.komoot.io/reverse?${params.toString()}`,
    'A consulta de endereço',
  );
  const address = feature && isBrazilianPhotonFeature(feature)
    ? mapPhotonAddress(feature)
    : null;
  PHOTON_REVERSE_CACHE.set(cacheKey, address);
  return address;
}
