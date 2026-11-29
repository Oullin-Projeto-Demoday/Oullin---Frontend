import assert from 'node:assert/strict';
import test from 'node:test';
import { demoIngredientFoods } from './nutritionDemoFoods.js';
import { calculateIngredientNutrients } from './nutritionCalculations.js';
import { searchLocalIngredientCatalog } from './nutritionSearchService.js';

test('provides local demo records with an explicit simulated-data source', () => {
  assert.ok(demoIngredientFoods.length > 0);
  assert.ok(demoIngredientFoods.every((food) => (
    food.source.type === 'demo-simulated'
    && food.source.name === 'Dados simulados para demonstração acadêmica'
    && food.nutritionPer100g.energyKcal !== null
  )));
});

test('searches preparation-aware demo foods by name and calculates real proportions', () => {
  const results = searchLocalIngredientCatalog(
    demoIngredientFoods,
    'arroz branco cozido',
  );
  const rice = results.find((food) => food.id === 'demo-arroz-branco-cozido');

  assert.ok(rice);
  assert.equal(rice.preparationState, 'boiled');
  assert.equal(rice.source.type, 'demo-simulated');
  assert.equal(
    calculateIngredientNutrients({ ...rice, amountGrams: '50' }).energyKcal.value,
    65,
  );
});
