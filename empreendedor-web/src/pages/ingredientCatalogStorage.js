import { normalizeIngredient, nutrientFields } from './nutritionCalculations.js';

export const ingredientCatalogStorageKey = 'oullin-nutrition-ingredient-catalog-v1';

function createCatalogId() {
  const randomId = globalThis.crypto?.randomUUID?.();
  return `catalog-${randomId || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function normalizeCatalogIngredient(value, index = 0) {
  const ingredient = normalizeIngredient(value, index);
  const referenceAmount = Number(value?.referenceAmount ?? value?.quantityReference?.amount);
  const referenceUnit = value?.referenceUnit || value?.quantityReference?.unit || 'g';

  return {
    ...ingredient,
    amountGrams: '',
    referenceAmount: Number.isFinite(referenceAmount) && referenceAmount > 0
      ? referenceAmount
      : 100,
    referenceUnit: typeof referenceUnit === 'string' && referenceUnit ? referenceUnit : 'g',
    nutritionPer100g: Object.fromEntries(nutrientFields.map(({ key }) => [
      key,
      ingredient.nutritionPer100g[key],
    ])),
  };
}

export function readIngredientCatalog(storage = globalThis.localStorage) {
  if (!storage) throw new Error('O armazenamento local não está disponível neste navegador.');
  const serialized = storage.getItem(ingredientCatalogStorageKey);
  if (!serialized) return [];

  let parsed;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    console.error('O catálogo local de ingredientes não pôde ser interpretado.', error);
    throw new Error('O catálogo local está inválido; não foi alterado.');
  }
  if (!Array.isArray(parsed)) {
    throw new Error('O catálogo local tem um formato inválido; não foi alterado.');
  }

  return parsed.map(normalizeCatalogIngredient);
}

export function writeIngredientCatalog(items, storage = globalThis.localStorage) {
  if (!storage) throw new Error('O armazenamento local não está disponível neste navegador.');
  storage.setItem(ingredientCatalogStorageKey, JSON.stringify(items.map(normalizeCatalogIngredient)));
}

function normalizeIdentity(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesSourceIdentity(existing, candidate) {
  if (
    candidate.source.recordId
    && existing.source.type === candidate.source.type
    && existing.source.recordId === candidate.source.recordId
  ) return true;

  return candidate.source.type === 'user-entered'
    && existing.source.type === candidate.source.type
    && normalizeIdentity(existing.name) === normalizeIdentity(candidate.name)
    && existing.preparationState === candidate.preparationState
    && normalizeIdentity(existing.source.reference) === normalizeIdentity(candidate.source.reference);
}

export function upsertIngredientCatalog(items, candidate) {
  const normalized = normalizeCatalogIngredient(candidate);
  const existingIndex = items.findIndex((item) => matchesSourceIdentity(item, normalized));
  const existing = existingIndex >= 0 ? items[existingIndex] : null;
  const savedIngredient = {
    ...normalized,
    id: existing?.id || (
      typeof candidate.id === 'string' && candidate.id.startsWith('catalog-')
        ? candidate.id
        : createCatalogId()
    ),
  };
  const nextItems = existing
    ? items.map((item, index) => (index === existingIndex ? savedIngredient : item))
    : [...items, savedIngredient];

  return { items: nextItems, ingredient: savedIngredient, created: !existing };
}

export function removeIngredientFromCatalog(items, id) {
  return items.filter((item) => item.id !== id);
}
