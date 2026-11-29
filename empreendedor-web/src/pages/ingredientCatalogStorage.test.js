import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ingredientCatalogStorageKey,
  readIngredientCatalog,
  removeIngredientFromCatalog,
  upsertIngredientCatalog,
  writeIngredientCatalog,
} from './ingredientCatalogStorage.js';

function createStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) || null,
    setItem: (key, value) => entries.set(key, value),
  };
}

function food(overrides = {}) {
  return {
    id: 'TBCA-123',
    name: 'Alimento de teste',
    description: 'Registro de teste; não é dado nutricional real.',
    category: 'Cereais e tubérculos',
    preparationState: 'boiled',
    referenceAmount: 100,
    referenceUnit: 'g',
    nutritionPer100g: { energyKcal: 125 },
    source: {
      type: 'tbca',
      name: 'Provedor de teste',
      reference: 'Referência TESTE-123',
      recordId: 'TBCA-123',
      verified: false,
    },
    ...overrides,
  };
}

test('persists and reloads the catalog in injected local storage', () => {
  const storage = createStorage();
  const saved = upsertIngredientCatalog([], food());
  writeIngredientCatalog(saved.items, storage);

  const reloaded = readIngredientCatalog(storage);
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].name, 'Alimento de teste');
  assert.equal(reloaded[0].category, 'Cereais e tubérculos');
  assert.equal(reloaded[0].referenceAmount, 100);
  assert.equal(reloaded[0].nutritionPer100g.energyKcal, 125);
  assert.equal(storage.getItem(ingredientCatalogStorageKey) !== null, true);
});

test('updates duplicate source records without creating another catalog item', () => {
  const first = upsertIngredientCatalog([], food());
  const updated = upsertIngredientCatalog(first.items, food({
    description: 'Descrição atualizada do provedor de teste.',
  }));

  assert.equal(updated.created, false);
  assert.equal(updated.items.length, 1);
  assert.equal(updated.ingredient.id, first.ingredient.id);
  assert.equal(updated.ingredient.description, 'Descrição atualizada do provedor de teste.');
});

test('removes only the requested catalog entry', () => {
  const first = upsertIngredientCatalog([], food());
  const second = upsertIngredientCatalog(first.items, food({
    id: 'TBCA-456',
    name: 'Outro alimento de teste',
    source: {
      type: 'tbca',
      name: 'Provedor de teste',
      reference: 'Referência TESTE-456',
      recordId: 'TBCA-456',
    },
  }));

  const remaining = removeIngredientFromCatalog(second.items, first.ingredient.id);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].source.recordId, 'TBCA-456');
});

test('does not silently replace malformed local catalog data', () => {
  const storage = createStorage();
  storage.setItem(ingredientCatalogStorageKey, '{invalid');
  const originalError = console.error;
  console.error = () => {};
  try {
    assert.throws(() => readIngredientCatalog(storage), /catálogo local está inválido/);
  } finally {
    console.error = originalError;
  }
  assert.equal(storage.getItem(ingredientCatalogStorageKey), '{invalid');
});
