import { useCallback, useRef, useState } from 'react';
import { readEntrepreneurProfile } from '../pages/entrepreneurProfileStorage.js';

const initialMapPlaceholder =
  'Preencha o endereço e selecione “Mostrar localização no mapa”.';
const addressFieldNames = [
  'state',
  'city',
  'neighborhood',
  'street',
  'streetNumber',
];
const photonCache = new Map();
const viaCepCache = new Map();
const BRAZIL_STATE_NAMES = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

function normalizeStreetName(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/^(rua|r|avenida|av|alameda|al|travessa|tv|estrada|rodovia)\.?\s+/, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeHouseNumber(value) {
  return String(value || '')
    .toLocaleLowerCase('pt-BR')
    .replace(/^n(?:[º°o.]|[uú]mero)?\s*/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeLocationName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]/g, '');
}

function normalizePostalCode(value) {
  return String(value || '').replace(/\D/g, '');
}

function getPhotonCity(place) {
  return (
    place.city ||
    place.town ||
    place.village ||
    place.municipality ||
    place.locality ||
    place.county ||
    ''
  );
}

function getPhotonStateCode(place) {
  const stateCode = String(place.statecode || place.state_code || '')
    .split('-')
    .pop()
    .toUpperCase();
  if (/^[A-Z]{2}$/.test(stateCode)) return stateCode;

  return Object.entries(BRAZIL_STATE_NAMES).find(
    ([, name]) => normalizeLocationName(name) === normalizeLocationName(place.state),
  )?.[0] || '';
}

function matchesAddressLocation(place, address) {
  const expectedCity = normalizeLocationName(address.city);
  const actualCity = normalizeLocationName(getPhotonCity(place));
  if (expectedCity && actualCity !== expectedCity) return false;

  const expectedStateCode = /^[a-z]{2}$/i.test(address.state)
    ? address.state.toUpperCase()
    : '';
  const actualStateCode = getPhotonStateCode(place);
  if (
    expectedStateCode &&
    actualStateCode &&
    actualStateCode !== expectedStateCode
  ) {
    return false;
  }
  if (
    !expectedStateCode &&
    address.state &&
    normalizeLocationName(address.state) !== normalizeLocationName(place.state)
  ) {
    return false;
  }

  const expectedPostalCode = normalizePostalCode(address.postalCode);
  if (expectedPostalCode) {
    const actualPostalCode = normalizePostalCode(place.postcode);
    if (actualPostalCode && actualPostalCode !== expectedPostalCode) return false;
    if (!actualPostalCode && !address.city && !address.state) return false;
  }

  return true;
}

function createPhotonQuery(address, includeStreetNumber = true) {
  const street = [
    address.street,
    includeStreetNumber ? address.streetNumber : '',
  ]
    .filter(Boolean)
    .join(' ');
  const state = /^[a-z]{2}$/i.test(address.state)
    ? BRAZIL_STATE_NAMES[address.state.toUpperCase()] || address.state
    : address.state;

  return [
    street,
    address.neighborhood,
    address.city,
    state,
    address.postalCode,
    'Brasil',
  ]
    .filter(Boolean)
    .join(', ');
}

async function searchPhoton(query) {
  const cacheKey = normalizeLocationName(query);
  if (photonCache.has(cacheKey)) return photonCache.get(cacheKey);

  const params = new URLSearchParams({ q: query, limit: '10' });
  const response = await fetch(
    `https://photon.komoot.io/api/?${params.toString()}`,
    { headers: { Accept: 'application/json' } },
  );
  if (response.status === 429) {
    throw new Error('A busca está temporariamente limitada (429).');
  }
  if (!response.ok) {
    throw new Error(`A busca de endereços falhou (${response.status}).`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.features)) {
    throw new Error('A resposta do serviço de busca está em um formato inválido.');
  }

  photonCache.set(cacheKey, data.features);
  return data.features;
}

function isBrazilianPhotonFeature(feature) {
  return ['br', 'brazil', 'brasil'].includes(
    String(
      feature.properties?.countrycode ||
        feature.properties?.country_code ||
        feature.properties?.country ||
        '',
    ).toLowerCase(),
  );
}

function mapPhotonFeature(feature) {
  const [longitudeValue, latitudeValue] = feature.geometry?.coordinates || [];
  return {
    ...feature.properties,
    lat: Number(latitudeValue),
    lon: Number(longitudeValue),
  };
}

function searchPhotonPlaces(features, address) {
  const expectedStreet = normalizeStreetName(address.street);
  const requestedNumber = normalizeHouseNumber(address.streetNumber);
  return features
    .filter(isBrazilianPhotonFeature)
    .map(mapPhotonFeature)
    .filter((place) => {
      const actualStreet = normalizeStreetName(place.street || place.name);
      const resultNumber = normalizeHouseNumber(place.housenumber);
      return (
        Number.isFinite(place.lat) &&
        Number.isFinite(place.lon) &&
        (!expectedStreet || actualStreet === expectedStreet) &&
        (!requestedNumber || !resultNumber || resultNumber === requestedNumber) &&
        matchesAddressLocation(place, address)
      );
    })
    .sort(
      (first, second) =>
        Number(Boolean(normalizeHouseNumber(second.housenumber))) -
        Number(Boolean(normalizeHouseNumber(first.housenumber))),
    );
}

async function findAddressOnMap(address, requestVersion, versionRef, setStatus) {
  const requestedNumber = normalizeHouseNumber(address.streetNumber);
  const queries = [
    createPhotonQuery(address),
    ...(requestedNumber ? [createPhotonQuery(address, false)] : []),
  ];
  let approximateResult = null;

  for (let index = 0; index < queries.length; index += 1) {
    if (requestVersion !== versionRef.current) return null;
    if (index > 0) {
      setStatus('Ainda não encontramos. Tentando outra forma de busca...');
    }

    const query = queries[index];
    if (!query.replace(/,\s*Brasil$/, '').trim()) continue;

    const places = searchPhotonPlaces(await searchPhoton(query), address);
    if (!places.length) continue;

    if (requestedNumber) {
      const exactPlace = places.find(
        (place) => normalizeHouseNumber(place.housenumber) === requestedNumber,
      );
      if (exactPlace) return { place: exactPlace, approximate: false };
      const streetPlace = places.find(
        (place) => !normalizeHouseNumber(place.housenumber),
      );
      if (streetPlace && !approximateResult) {
        approximateResult = { place: streetPlace, approximate: true };
      }
      continue;
    }

    const fallbackPlace = places[0];
    if (!approximateResult) {
      approximateResult = {
        place: fallbackPlace,
        approximate: !address.street || index > 0,
      };
    }

    if (address.street) {
      return { place: fallbackPlace, approximate: false };
    }
  }

  return approximateResult;
}

function makeOpenStreetMapUrl(latitude, longitude, showMarker = true) {
  const margin = 0.003;
  const bounds = [
    longitude - margin,
    latitude - margin,
    longitude + margin,
    latitude + margin,
  ].join(',');
  const params = new URLSearchParams({ bbox: bounds, layer: 'mapnik' });
  if (showMarker) params.set('marker', `${latitude},${longitude}`);
  return `https://www.openstreetmap.org/export/embed.html?${params}`;
}

const DEFAULT_MAP_URL = makeOpenStreetMapUrl(-23.5505, -46.6333, false);
const DEFAULT_MAP_STATUS =
  'Mapa de referência em São Paulo. Busque o endereço para centralizar o marcador.';

export default function useBusinessAddress() {
  const [fields, setFields] = useState(() => {
    const profile = readEntrepreneurProfile();
    return {
      businessName: profile.business.displayName,
      ...profile.business.address,
    };
  });
  const [cepStatus, setCepStatus] = useState('');
  const [mapStatus, setMapStatus] = useState(DEFAULT_MAP_STATUS);
  const [mapPlaceholder, setMapPlaceholder] = useState(initialMapPlaceholder);
  const [mapUrl, setMapUrl] = useState(DEFAULT_MAP_URL);
  const [mapLink, setMapLink] = useState('');
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [isSearchingMap, setIsSearchingMap] = useState(false);

  const postalCodeRef = useRef('');
  const lastRequestedCepRef = useRef('');
  const lastAutoFilledCepRef = useRef('');
  const lastAutoFilledValuesRef = useRef(null);
  const cepRequestIdRef = useRef(0);
  const mapSearchVersionRef = useRef(0);
  const mapWasFoundRef = useRef(false);
  const invalidateMapPreview = useCallback(() => {
    mapSearchVersionRef.current += 1;
    setIsSearchingMap(false);
    setMapUrl(DEFAULT_MAP_URL);
    setMapLink('');

    if (mapWasFoundRef.current) {
      setMapPlaceholder(
        'O endereço foi alterado. Busque novamente para atualizar o mapa.',
      );
      setMapStatus(
        'O endereço foi alterado. Busque novamente para atualizar o mapa.',
      );
    } else {
      setMapPlaceholder(initialMapPlaceholder);
      setMapStatus(DEFAULT_MAP_STATUS);
    }

    mapWasFoundRef.current = false;
  }, []);

  const lookupAddressByCep = useCallback(
    async (value, force = false) => {
      const cep = value.replace(/\D/g, '');
      if (cep.length !== 8) {
        if (force) {
          setCepStatus('Digite um CEP com 8 números para buscar o endereço.');
        }
        return;
      }

      if (
        !force &&
        (cep === lastRequestedCepRef.current ||
          cep === lastAutoFilledCepRef.current)
      ) {
        return;
      }

      lastRequestedCepRef.current = cep;
      const requestId = ++cepRequestIdRef.current;
      setIsLookingUpCep(true);
      setCepStatus('Buscando endereço pelo CEP...');

      try {
        let address = viaCepCache.get(cep);
        if (!address) {
          const response = await fetch(
            `https://viacep.com.br/ws/${cep}/json/`,
            { headers: { Accept: 'application/json' } },
          );
          if (!response.ok) {
            throw new Error(`ViaCEP respondeu com o status ${response.status}.`);
          }

          address = await response.json();
          if (address.erro) {
            if (requestId === cepRequestIdRef.current) {
              setCepStatus(
                'CEP não encontrado. Confira os números e tente novamente.',
              );
            }
            return;
          }
          viaCepCache.set(cep, address);
        }

        if (
          requestId !== cepRequestIdRef.current ||
          postalCodeRef.current.replace(/\D/g, '') !== cep
        ) {
          return;
        }

        const autoFilledValues = {
          state: address.uf || '',
          city: address.localidade || '',
          neighborhood: address.bairro || '',
          street: address.logradouro || '',
        };
        setFields((current) => ({ ...current, ...autoFilledValues }));
        lastAutoFilledCepRef.current = cep;
        lastAutoFilledValuesRef.current = autoFilledValues;
        invalidateMapPreview();

        const hasCompleteAddress = Object.values(autoFilledValues).every(Boolean);
        setCepStatus(
          hasCompleteAddress
            ? 'Endereço preenchido pelo CEP. Informe o número e complemento, se houver.'
            : 'CEP encontrado, mas alguns dados não estão disponíveis. Confira o endereço.',
        );
      } catch (error) {
        if (requestId !== cepRequestIdRef.current) return;
        console.error('Não foi possível consultar o CEP na ViaCEP.', error);
        setCepStatus(
          'Não foi possível buscar o CEP agora. Confira sua conexão e tente novamente.',
        );
      } finally {
        if (requestId === cepRequestIdRef.current) {
          setIsLookingUpCep(false);
        }
      }
    },
    [invalidateMapPreview],
  );

  const updateField = useCallback(
    (name, value) => {
      if (name === 'postalCode') {
        postalCodeRef.current = value;
        const digits = value.replace(/\D/g, '');
        cepRequestIdRef.current += 1;
        lastRequestedCepRef.current = '';
        setIsLookingUpCep(false);
        setCepStatus('');

        const autoFilledValues = lastAutoFilledValuesRef.current;
        if (
          autoFilledValues &&
          digits !== lastAutoFilledCepRef.current
        ) {
          setFields((current) => {
            const next = { ...current, postalCode: value };
            for (const [field, autoValue] of Object.entries(autoFilledValues)) {
              if (next[field] === autoValue) next[field] = '';
            }
            return next;
          });
          lastAutoFilledCepRef.current = '';
          lastAutoFilledValuesRef.current = null;
        } else {
          setFields((current) => ({ ...current, postalCode: value }));
        }

        invalidateMapPreview();
        if (digits.length === 8) {
          void lookupAddressByCep(value);
        }
        return;
      }

      setFields((current) => ({ ...current, [name]: value }));
      invalidateMapPreview();
    },
    [invalidateMapPreview, lookupAddressByCep],
  );

  const searchMap = useCallback(async () => {
    const address = {
      street: fields.street.trim(),
      streetNumber: fields.streetNumber.trim(),
      neighborhood: fields.neighborhood.trim(),
      city: fields.city.trim(),
      state: fields.state.trim(),
      postalCode: fields.postalCode.trim(),
    };
    const hasPostalCode = Boolean(address.postalCode);
    const hasStreetAndCity = address.street && address.city;
    const hasCityAndState = address.city && address.state;

    if (address.streetNumber && !address.street) {
      setMapStatus('Informe a rua junto com o número para confirmar o endereço.');
      return;
    }

    if (!hasPostalCode && !hasStreetAndCity && !hasCityAndState) {
      setMapStatus(
        'Para localizar no mapa, informe o CEP, a rua e a cidade, ou a cidade e o estado.',
      );
      return;
    }

    const requestVersion = mapSearchVersionRef.current;
    setIsSearchingMap(true);
    setMapStatus('Buscando endereço no mapa...');
    setMapPlaceholder('');
    setMapUrl(DEFAULT_MAP_URL);
    setMapLink('');
    mapWasFoundRef.current = false;

    try {
      const searchResult = await findAddressOnMap(
        address,
        requestVersion,
        mapSearchVersionRef,
        setMapStatus,
      );
      if (requestVersion !== mapSearchVersionRef.current) return;

      if (!searchResult) {
        setMapStatus(
          address.streetNumber
            ? 'Não encontramos o número exato nessa rua e localidade. Confira os dados e tente novamente.'
            : 'Não encontramos esse endereço. Confira o CEP ou tente buscar pela rua, cidade e estado.',
        );
        setMapPlaceholder(
          address.streetNumber
            ? 'O número informado não foi confirmado. Confira a rua, número, cidade e CEP.'
            : 'O endereço não foi encontrado. Revise os dados e tente uma busca mais ampla.',
        );
        return;
      }

      const { place, approximate } = searchResult;
      const latitude = Number(place.lat);
      const longitude = Number(place.lon);
      setMapUrl(makeOpenStreetMapUrl(latitude, longitude));
      setMapLink(
        `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`,
      );
      mapWasFoundRef.current = true;
      setMapStatus(
        approximate
          ? address.streetNumber
            ? 'Não foi possível confirmar o número da casa. O marcador pode ser aproximado; confira no mapa.'
            : 'Encontramos uma localização aproximada. Confira o marcador no mapa.'
          : 'Localização encontrada. Confira se o marcador corresponde ao endereço.',
      );
    } catch (error) {
      if (requestVersion !== mapSearchVersionRef.current) return;

      console.error('Não foi possível localizar o endereço no Photon.', error);
      if (error.message.includes('(429)')) {
        setMapStatus(
          'A busca está temporariamente ocupada. Aguarde um instante e tente novamente.',
        );
      } else if (
        error.message.startsWith('A busca de endereços falhou') ||
        error.message.startsWith('A resposta do serviço de busca')
      ) {
        setMapStatus(error.message);
      } else {
        setMapStatus(
          'Não foi possível buscar o endereço agora. Confira sua conexão e tente novamente.',
        );
      }
      setMapPlaceholder(
        'Não foi possível carregar o mapa. Confira sua conexão e tente novamente.',
      );
    } finally {
      if (requestVersion === mapSearchVersionRef.current) {
        window.setTimeout(() => setIsSearchingMap(false), 1100);
      }
    }
  }, [fields]);

  return {
    fields,
    cepStatus,
    mapStatus,
    mapPlaceholder,
    mapUrl,
    mapLink,
    isLookingUpCep,
    isSearchingMap,
    updateField,
    lookupAddressByCep,
    searchMap,
  };
}
