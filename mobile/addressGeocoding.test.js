import assert from 'node:assert/strict';
import test from 'node:test';
import {
  reverseGeocodedAddress,
  searchAddresses,
} from './addressGeocoding.js';

const originalFetch = globalThis.fetch;

function photonFeature({
  houseNumber,
  id,
  street = 'Avenida Paulista',
} = {}) {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-46.6544, -23.5614] },
    properties: {
      city: 'São Paulo',
      countrycode: 'BR',
      housenumber: houseNumber,
      name: street,
      osm_id: id,
      osm_type: 'way',
      postcode: '01310-200',
      state: 'São Paulo',
      street,
    },
  };
}

function photonResponse(features, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ features }),
  };
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('searches Photon without a key and returns an exact Brazilian house number', async () => {
  let requestUrl;
  globalThis.fetch = async (url, options) => {
    requestUrl = new URL(url);
    assert.equal(options.headers.Accept, 'application/json');
    return photonResponse([photonFeature({ houseNumber: '1578', id: 1 })]);
  };

  const [address] = await searchAddresses(
    'Avenida Paulista, 1578, São Paulo - SP',
  );

  assert.equal(requestUrl.hostname, 'photon.komoot.io');
  assert.equal(requestUrl.pathname, '/api/');
  assert.equal(requestUrl.searchParams.has('apiKey'), false);
  assert.equal(address.number, '1578');
  assert.deepEqual(address.coordinates, {
    latitude: -23.5614,
    longitude: -46.6544,
  });
});

test('marks street-only Photon results as approximate when a house number was requested', async () => {
  let requestCount = 0;
  globalThis.fetch = async () => {
    requestCount += 1;
    return photonResponse(
      requestCount === 1
        ? [photonFeature({ houseNumber: '56', id: 2, street: 'Rua Tito' })]
        : [photonFeature({ id: 3, street: 'Rua Tito' })],
    );
  };

  const [address] = await searchAddresses('Rua Tito, 54, São Paulo - SP');

  assert.equal(requestCount, 2);
  assert.equal(address.number, '');
  assert.equal(address.numberNeedsConfirmation, true);
  assert.equal(address.requestedNumber, '54');
});

test('reverse geocodes coordinates through Photon without a key', async () => {
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = new URL(url);
    return photonResponse([photonFeature({ houseNumber: '1578', id: 4 })]);
  };

  const address = await reverseGeocodedAddress({
    latitude: -23.5614,
    longitude: -46.6544,
  });

  assert.equal(requestUrl.pathname, '/reverse');
  assert.equal(requestUrl.searchParams.has('apiKey'), false);
  assert.equal(requestUrl.searchParams.get('lat'), '-23.5614');
  assert.equal(address.number, '1578');
});
