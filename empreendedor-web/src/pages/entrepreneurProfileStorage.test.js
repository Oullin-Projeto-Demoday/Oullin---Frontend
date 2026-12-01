import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildEntrepreneurProfilePayload,
  entrepreneurProfileStorageKey,
  getEntrepreneurName,
  readEntrepreneurProfile,
  saveEntrepreneurProfile,
} from './entrepreneurProfileStorage.js';

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.get(key) || null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test('merges signup steps into a backend-ready entrepreneur profile', () => {
  const storage = createStorage();
  saveEntrepreneurProfile({
    entrepreneur: {
      name: ' Ana Silva ',
      email: ' ana@example.com ',
      preferredContact: 'email',
    },
  }, storage);
  saveEntrepreneurProfile({
    business: {
      displayName: ' Marmitas da Ana ',
      category: 'Refeições',
      imageDataUrl: 'data:image/jpeg;base64,abc123',
      address: { city: 'São Paulo', state: 'SP' },
    },
  }, storage);
  saveEntrepreneurProfile({
    business: {
      legalName: 'Ana Silva Refeições',
      cnpj: '12.345.678/0001-90',
      deliveryProgram: 'own',
    },
  }, storage);

  const profile = readEntrepreneurProfile(storage);
  assert.equal(profile.entrepreneur.name, 'Ana Silva');
  assert.equal(getEntrepreneurName(profile), 'Ana Silva');
  assert.equal(profile.entrepreneur.email, 'ana@example.com');
  assert.equal(profile.business.displayName, 'Marmitas da Ana');
  assert.equal(profile.business.imageDataUrl, 'data:image/jpeg;base64,abc123');
  assert.equal(profile.business.address.city, 'São Paulo');
  assert.equal(profile.business.address.state, 'SP');
  assert.equal(profile.business.legalName, 'Ana Silva Refeições');
  assert.equal(profile.business.cnpj, '12.345.678/0001-90');
  assert.equal(profile.business.deliveryProgram, 'own');
  assert.equal(profile.schemaVersion, 1);
  assert.equal(JSON.parse(storage.getItem(entrepreneurProfileStorageKey)).entrepreneur.phone, '');
});

test('keeps empty profiles serializable and rejects malformed stored data', () => {
  const storage = createStorage();
  const emptyProfile = readEntrepreneurProfile(storage);
  assert.equal(emptyProfile.business.displayName, '');
  assert.equal(emptyProfile.business.deliveryProgram, 'oullin');
  assert.equal(getEntrepreneurName(emptyProfile), 'empreendedor');
  storage.setItem(entrepreneurProfileStorageKey, '{');
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    assert.throws(
      () => readEntrepreneurProfile(storage),
      /dados do perfil estão inválidos/,
    );
  } finally {
    console.error = originalConsoleError;
  }
  assert.equal(
    buildEntrepreneurProfilePayload({ business: { displayName: ' Loja ' } }).business.displayName,
    'Loja',
  );
  assert.equal(
    buildEntrepreneurProfilePayload({
      business: { deliveryProgram: 'invalid' },
    }).business.deliveryProgram,
    'oullin',
  );
});
