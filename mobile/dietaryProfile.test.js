import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDietaryProfileRules,
  getFoodProfileCompatibility,
  prioritizeMealsForProfile,
} from './dietaryProfile.js';

test('keeps every meal visible and prioritizes confirmed profile matches', () => {
  const rules = getDietaryProfileRules({ restrictions: ['Veganismo'] });
  const meals = [
    { id: 'unknown-first' },
    { id: 'incompatible', dietaryCompatibility: { vegan: false } },
    { id: 'compatible', dietaryCompatibility: { vegan: true } },
    { id: 'unknown-second' },
  ];

  const prioritized = prioritizeMealsForProfile(meals, rules);

  assert.equal(prioritized.length, meals.length);
  assert.deepEqual(prioritized.map(({ id }) => id), [
    'compatible',
    'unknown-first',
    'unknown-second',
    'incompatible',
  ]);
});

test('distinguishes confirmed, unconfirmed, and explicitly incompatible meals', () => {
  const [veganRule] = getDietaryProfileRules({ restrictions: ['Veganismo'] });

  assert.equal(
    getFoodProfileCompatibility({ filters: ['Vegano'] }, [veganRule]),
    'compatible',
  );
  assert.equal(getFoodProfileCompatibility({}, [veganRule]), 'unconfirmed');
  assert.equal(
    getFoodProfileCompatibility(
      { dietaryCompatibility: { vegan: false } },
      [veganRule],
    ),
    'incompatible',
  );
});
