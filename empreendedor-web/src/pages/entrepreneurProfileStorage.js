export const entrepreneurProfileStorageKey = 'oullin-entrepreneur-profile-v1';

const emptyAddress = {
  postalCode: '',
  state: '',
  city: '',
  neighborhood: '',
  street: '',
  streetNumber: '',
  complement: '',
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringValue(value) {
  return typeof value === 'string' ? value : '';
}

export function buildEntrepreneurProfilePayload(profile = {}) {
  const entrepreneur = isRecord(profile.entrepreneur) ? profile.entrepreneur : {};
  const business = isRecord(profile.business) ? profile.business : {};
  const address = isRecord(business.address) ? business.address : {};

  return {
    schemaVersion: 1,
    entrepreneur: {
      name: stringValue(entrepreneur.name).trim(),
      email: stringValue(entrepreneur.email).trim(),
      phone: stringValue(entrepreneur.phone).trim(),
      preferredContact: stringValue(entrepreneur.preferredContact).trim(),
    },
    business: {
      displayName: stringValue(business.displayName).trim(),
      legalName: stringValue(business.legalName).trim(),
      cnpj: stringValue(business.cnpj).trim(),
      category: stringValue(business.category).trim(),
      deliveryProgram:
        business.deliveryProgram === 'own' ? 'own' : 'oullin',
      imageDataUrl: stringValue(business.imageDataUrl),
      address: Object.fromEntries(
        Object.keys(emptyAddress).map((field) => [
          field,
          stringValue(address[field]).trim(),
        ]),
      ),
    },
  };
}

export function readEntrepreneurProfile(storage = globalThis.localStorage) {
  if (!storage) throw new Error('O armazenamento local não está disponível neste navegador.');
  const serialized = storage.getItem(entrepreneurProfileStorageKey);
  if (!serialized) return buildEntrepreneurProfilePayload();

  let parsed;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    console.error('O perfil do empreendedor não pôde ser interpretado.', error);
    throw new Error('Os dados do perfil estão inválidos; não foram alterados.');
  }
  if (!isRecord(parsed) || parsed.schemaVersion !== 1) {
    throw new Error('Os dados do perfil têm um formato inválido; não foram alterados.');
  }

  return buildEntrepreneurProfilePayload(parsed);
}

export function getEntrepreneurName(profile = readEntrepreneurProfile()) {
  return profile.entrepreneur.name || 'empreendedor';
}

export function saveEntrepreneurProfile(updates, storage = globalThis.localStorage) {
  const current = readEntrepreneurProfile(storage);
  const updateEntrepreneur = isRecord(updates?.entrepreneur) ? updates.entrepreneur : {};
  const updateBusiness = isRecord(updates?.business) ? updates.business : {};
  const updateAddress = isRecord(updateBusiness.address) ? updateBusiness.address : {};

  const payload = buildEntrepreneurProfilePayload({
    entrepreneur: { ...current.entrepreneur, ...updateEntrepreneur },
    business: {
      ...current.business,
      ...updateBusiness,
      address: { ...current.business.address, ...updateAddress },
    },
  });
  storage.setItem(entrepreneurProfileStorageKey, JSON.stringify(payload));
  return payload;
}
