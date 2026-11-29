import { createDemoStarterIngredients } from './nutritionDemoFoods.js';

export const ingredientDraftStorageKey = 'oullin-ingredient-allergen-draft';
export const technicalSheetDraftStorageKey = 'oullin-technical-sheet-draft';

export const initialIngredients = [];
export const initialCustomerIngredients = '';

export function getInitialIngredients(dishName) {
  return dishName === 'Marmita de frango'
    ? createDemoStarterIngredients()
    : initialIngredients;
}

function getDishDraftKey(storageKey, dishName) {
  return `${storageKey}:${encodeURIComponent(dishName)}`;
}

function readDraft(storageKey, dishName) {
  const dishSaved = sessionStorage.getItem(getDishDraftKey(storageKey, dishName));
  const saved = dishSaved || sessionStorage.getItem(storageKey);
  if (!saved) return null;
  const draft = JSON.parse(saved);
  return draft?.dishName === dishName ? draft : null;
}

function writeDraft(storageKey, draft) {
  if (!draft || typeof draft.dishName !== 'string' || !draft.dishName) {
    throw new Error('O rascunho precisa identificar o prato.');
  }
  const serialized = JSON.stringify(draft);
  sessionStorage.setItem(getDishDraftKey(storageKey, draft.dishName), serialized);
  sessionStorage.setItem(storageKey, serialized);
}

const demoIngredients = [
  ['chicken', 'Peito de frango grelhado', '120'],
  ['rice', 'Arroz cozido', '120'],
  ['potato', 'Purê de batata', '100'],
  ['herbs', 'Cebolinha e temperos', '10'],
];

function hasUnchangedDemoIngredients(ingredients) {
  return ingredients.length === demoIngredients.length
    && demoIngredients.every(([id, name, amount], index) => {
      const ingredient = ingredients[index];
      return ingredient?.id === id
        && ingredient?.name === name
        && String(ingredient?.amountGrams ?? ingredient?.amount ?? '') === amount;
    });
}

function migrateUnchangedDemoDraft(draft) {
  const hasDemoIngredients = hasUnchangedDemoIngredients(draft.ingredients);
  const demoCustomerIngredients =
    'Peito de frango, arroz branco, batata, leite, manteiga, cebolinha, sal, alho e azeite.';
  const allergenIds = [
    'gluten', 'milk', 'eggs', 'fish', 'crustaceans', 'mollusks', 'peanuts',
    'nuts', 'soy', 'sesame', 'mustard', 'celery', 'sulfites', 'lupin',
  ];
  const hasDefaultAllergens = allergenIds.every((id) => (
    draft.allergenStates?.[id] === (id === 'milk' ? 'contains' : 'none')
  ));

  return {
    ...draft,
    ingredients: hasDemoIngredients ? [] : draft.ingredients,
    allergenStates: hasDemoIngredients && hasDefaultAllergens ? {} : (draft.allergenStates || {}),
    customerIngredients: draft.customerIngredients === demoCustomerIngredients
      ? ''
      : draft.customerIngredients,
  };
}

export function readIngredientDraft(dishName) {
  try {
    const draft = readDraft(ingredientDraftStorageKey, dishName);
    if (Array.isArray(draft?.ingredients)) {
      return migrateUnchangedDemoDraft({
        ...draft,
        allergenStates: draft.allergenStates || {},
        customerIngredients: typeof draft.customerIngredients === 'string'
          ? draft.customerIngredients
          : '',
      });
    }
    return null;
  } catch (error) {
    console.error('Não foi possível recuperar os ingredientes salvos.', error);
    return null;
  }
}

export function readTechnicalSheetDraft(dishName) {
  try {
    const draft = readDraft(technicalSheetDraftStorageKey, dishName);
    if (Array.isArray(draft?.ingredients)) {
      return {
        ...draft,
        ingredients: hasUnchangedDemoIngredients(draft.ingredients) ? [] : draft.ingredients,
      };
    }
    return null;
  } catch (error) {
    console.error('Não foi possível recuperar a ficha técnica salva.', error);
    return null;
  }
}

export function writeIngredientDraft(draft) {
  writeDraft(ingredientDraftStorageKey, draft);
}

export function writeTechnicalSheetDraft(draft) {
  writeDraft(technicalSheetDraftStorageKey, draft);
}
