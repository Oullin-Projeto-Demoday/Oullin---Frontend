import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getInitialIngredients,
  readIngredientDraft,
  readTechnicalSheetDraft,
  writeIngredientDraft,
  writeTechnicalSheetDraft,
} from './dishFlowStorage.js';

function installSessionStorage() {
  const entries = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => entries.get(key) || null,
      setItem: (key, value) => entries.set(key, value),
    },
  });
  return () => {
    if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous);
    else delete globalThis.sessionStorage;
  };
}

test('keeps ingredient and technical drafts separate when switching dishes', () => {
  const restore = installSessionStorage();
  try {
    writeIngredientDraft({ dishName: 'Prato A', ingredients: [{ id: 'a' }] });
    writeTechnicalSheetDraft({ dishName: 'Prato A', ingredients: [{ id: 'a' }] });
    writeIngredientDraft({ dishName: 'Prato B', ingredients: [{ id: 'b' }] });
    writeTechnicalSheetDraft({ dishName: 'Prato B', ingredients: [{ id: 'b' }] });

    assert.equal(readIngredientDraft('Prato A').ingredients[0].id, 'a');
    assert.equal(readTechnicalSheetDraft('Prato A').ingredients[0].id, 'a');
    assert.equal(readIngredientDraft('Prato B').ingredients[0].id, 'b');
    assert.equal(readTechnicalSheetDraft('Prato B').ingredients[0].id, 'b');
  } finally {
    restore();
  }
});

test('provides a simulated starter recipe only for the demo dish', () => {
  const starter = getInitialIngredients('Marmita de frango');

  assert.deepEqual(
    starter.map(({ name, amountGrams }) => [name, amountGrams]),
    [
      ['Peito de frango grelhado', '120'],
      ['Arroz branco cozido', '120'],
      ['Purê de batata', '100'],
      ['Cebolinha e temperos', '10'],
    ],
  );
  assert.ok(starter.every((ingredient) => ingredient.source.type === 'demo-simulated'));
  assert.deepEqual(getInitialIngredients('Prato personalizado'), []);
});
