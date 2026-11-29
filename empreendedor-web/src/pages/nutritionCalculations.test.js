import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTechnicalSheetPayload,
  calculateIngredientNutrients,
  calculateRecipeNutrition,
  nutrientFields,
} from './nutritionCalculations.js';
import { searchTbcaFoods } from './tbcaFoods.js';

function ingredient(overrides = {}) {
  return {
    id: 'rice-prepared',
    name: 'Arroz branco',
    preparationState: 'boiled',
    amountGrams: '50',
    nutritionPer100g: Object.fromEntries(nutrientFields.map(({ key }) => [key, 100])),
    source: {
      type: 'user-entered',
      name: 'Rótulo de demonstração de teste',
      reference: 'Referência de teste',
      verified: false,
    },
    ...overrides,
  };
}

test('scales per-100-g nutrients and derives recipe, 100-g, and portion values', () => {
  const item = ingredient();
  const scaled = calculateIngredientNutrients(item);
  const recipe = calculateRecipeNutrition([item], {
    finalWeightGrams: '125',
    portionCount: '2',
  });

  assert.equal(scaled.energyKcal.value, 50);
  assert.equal(recipe.total.energyKcal.value, 50);
  assert.equal(recipe.total.energyKcal.complete, true);
  assert.equal(recipe.per100g.energyKcal.value, 40);
  assert.equal(recipe.perPortion.energyKcal.value, 25);
});

test('keeps missing values unavailable and marks partial totals', () => {
  const item = ingredient({
    nutritionPer100g: {
      energyKcal: 200,
      carbohydratesG: null,
    },
  });
  const recipe = calculateRecipeNutrition([item], {
    finalWeightGrams: '50',
    portionCount: '1',
  });

  assert.equal(recipe.total.energyKcal.value, 100);
  assert.equal(recipe.total.energyKcal.complete, true);
  assert.equal(recipe.per100g.energyKcal.value, 200);
  assert.equal(recipe.total.carbohydratesG.value, 0);
  assert.equal(recipe.total.carbohydratesG.complete, false);
});

test('builds a backend-ready payload with source, preparation, yield, and calculations', () => {
  const payload = buildTechnicalSheetPayload({
    dishName: 'Arroz',
    ingredients: [ingredient()],
    finalWeightGrams: '100',
    portionCount: '1',
  });

  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.ingredients[0].preparationState, 'boiled');
  assert.equal(payload.ingredients[0].source.reference, 'Referência de teste');
  assert.equal(payload.preparation.finalWeightGrams, 100);
  assert.equal(payload.nutrition.perPortion.energyKcal.value, 50);
});

test('preserves optional reference and source nutrient metadata in the payload', () => {
  const payload = buildTechnicalSheetPayload({
    dishName: 'Arroz',
    ingredients: [ingredient({
      referenceAmount: 100,
      referenceUnit: 'g',
      additionalNutrients: [{ id: 'iron', name: 'Ferro', unit: 'mg', valuePer100g: 1.4 }],
      source: {
        type: 'tbca',
        name: 'Provedor de teste',
        reference: 'TEST-2',
        recordId: 'TEST-2',
        verified: false,
        url: 'https://example.test/record',
        retrievedAt: '2026-01-01',
      },
    })],
  });

  assert.deepEqual(payload.ingredients[0].reference, { amount: 100, unit: 'g' });
  assert.deepEqual(payload.ingredients[0].additionalNutrients, [{
    id: 'iron',
    name: 'Ferro',
    unit: 'mg',
    valuePer100g: 1.4,
  }]);
  assert.equal(payload.ingredients[0].source.retrievedAt, '2026-01-01');
});

test('scales and summarizes additional source nutrients without filling missing values with zero', () => {
  const firstIngredient = ingredient({
    amountGrams: '50',
    additionalNutrients: [{ id: 'iron', name: 'Ferro', unit: 'mg', valuePer100g: 2 }],
  });
  const secondIngredient = ingredient({
    id: 'second-food',
    amountGrams: '50',
    additionalNutrients: [],
  });
  const nutrition = calculateRecipeNutrition([firstIngredient, secondIngredient], {
    finalWeightGrams: '100',
    portionCount: '2',
  });
  const iron = nutrition.additionalNutrients[0];

  assert.equal(iron.total.value, 1);
  assert.equal(iron.total.complete, false);
  assert.equal(iron.per100g.value, null);
  assert.equal(iron.perPortion.value, null);

  const complete = calculateRecipeNutrition([firstIngredient], {
    finalWeightGrams: '100',
    portionCount: '2',
  }).additionalNutrients[0];
  assert.equal(complete.total.value, 1);
  assert.equal(complete.per100g.value, 1);
  assert.equal(complete.perPortion.value, 0.5);
});

test('reports the disconnected TBCA search and supports an injected result provider', async () => {
  const unavailable = await searchTbcaFoods({ query: 'arroz cru' });
  assert.equal(unavailable.status, 'not-configured');
  assert.deepEqual(unavailable.results, []);

  let receivedQuery;
  const connected = await searchTbcaFoods({
    query: ' arroz cru ',
    preparationState: 'raw',
    adapter: async (request) => {
      receivedQuery = request;
      return [{
        id: 'test-record',
        name: 'Test provider food',
        preparationState: 'raw',
        nutritionPer100g: { energyKcal: 125 },
        source: { name: 'Test provider', reference: 'TEST-1' },
      }];
    },
  });

  assert.deepEqual(receivedQuery, { query: 'arroz cru', preparationState: 'raw' });
  assert.equal(connected.results[0].nutritionPer100g.energyKcal, 125);
  assert.equal(connected.results[0].nutritionPer100g.carbohydratesG, null);
});
