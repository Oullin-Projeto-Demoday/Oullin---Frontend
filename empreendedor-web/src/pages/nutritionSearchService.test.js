import assert from 'node:assert/strict';
import test from 'node:test';
import {
  inferPreparationState,
  scoreFoodMatch,
  searchLocalIngredientCatalog,
  searchNutritionSources,
} from './nutritionSearchService.js';

const cookedRice = {
  id: 'catalog-test-rice',
  name: 'Arroz branco',
  description: 'Arroz branco cozido.',
  preparationState: 'boiled',
  source: { type: 'user-entered', name: 'Fonte de teste', reference: 'TESTE', verified: false },
  nutritionPer100g: { energyKcal: 100 },
};

test('infers preparation state from the search text and ranks text matches', () => {
  assert.equal(inferPreparationState('Peito de frango grelhado'), 'grilled');
  assert.deepEqual(scoreFoodMatch('arroz branco cozido', cookedRice), {
    score: 1,
    requestedPreparation: 'boiled',
    stateMatches: true,
    preparationConflict: false,
    label: 'Correspondência textual forte',
  });
});

test('marks a different preparation and keeps it out of the top local matches', () => {
  const rawRice = { ...cookedRice, preparationState: 'raw', description: 'Arroz branco cru.' };
  const match = scoreFoodMatch('arroz branco cozido', rawRice);
  const results = searchLocalIngredientCatalog([rawRice, cookedRice], 'arroz branco cozido');

  assert.equal(match.stateMatches, false);
  assert.equal(match.label, 'Preparo diferente: Cru');
  assert.equal(results[0].preparationState, 'boiled');
  assert.equal(scoreFoodMatch('arroz cozido', cookedRice, 'raw').preparationConflict, true);
});

test('searches local records by category even when no name query is entered', () => {
  const legumes = searchLocalIngredientCatalog([
    cookedRice,
    { ...cookedRice, id: 'beans', name: 'Feijão carioca', category: 'Leguminosas' },
  ], '', '', 'Leguminosas');

  assert.equal(legumes.length, 1);
  assert.equal(legumes[0].name, 'Feijão carioca');
});

test('does not claim source results when providers are absent and uses provider priority', async () => {
  assert.equal((await searchNutritionSources({ query: 'arroz' })).status, 'not-configured');

  const calls = [];
  const response = await searchNutritionSources({
    query: 'arroz cozido',
    providers: [
      {
        id: 'fallback',
        priority: 2,
        search: async () => {
          calls.push('fallback');
          return { status: 'ready', results: [] };
        },
      },
      {
        id: 'tbca',
        priority: 1,
        search: async () => {
          calls.push('tbca');
          return { status: 'ready', results: [{ ...cookedRice, source: { ...cookedRice.source, type: 'tbca' } }] };
        },
      },
    ],
  });

  assert.deepEqual(calls, ['tbca']);
  assert.equal(response.status, 'found');
  assert.equal(response.results[0].providerId, 'tbca');
});
