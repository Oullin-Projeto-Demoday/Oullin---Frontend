export const nutrientFields = [
  { key: 'energyKcal', label: 'Energia', unit: 'kcal' },
  { key: 'carbohydratesG', label: 'Carboidratos', unit: 'g' },
  { key: 'proteinG', label: 'Proteínas', unit: 'g' },
  { key: 'totalFatG', label: 'Gorduras totais', unit: 'g' },
  { key: 'saturatedFatG', label: 'Gorduras saturadas', unit: 'g' },
  { key: 'fiberG', label: 'Fibra alimentar', unit: 'g' },
  { key: 'sugarsG', label: 'Açúcares', unit: 'g' },
  { key: 'sodiumMg', label: 'Sódio', unit: 'mg' },
];

export const preparationStates = [
  { value: 'raw', label: 'Cru' },
  { value: 'boiled', label: 'Cozido' },
  { value: 'baked', label: 'Assado' },
  { value: 'grilled', label: 'Grelhado' },
  { value: 'fried', label: 'Frito' },
  { value: 'steamed', label: 'No vapor' },
  { value: 'other', label: 'Outro / sem especificação' },
];

function readNonNegativeNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function readPositiveNumber(value) {
  const parsed = readNonNegativeNumber(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

function readPositiveInteger(value) {
  const parsed = readPositiveNumber(value);
  return parsed !== null && Number.isInteger(parsed) ? parsed : null;
}

export function normalizeIngredient(ingredient, index = 0) {
  const source = ingredient?.source;
  const nutrition = ingredient?.nutritionPer100g || {};
  const additionalNutrients = Array.isArray(ingredient?.additionalNutrients)
    ? ingredient.additionalNutrients.flatMap((nutrient) => {
      if (!nutrient || typeof nutrient !== 'object') return [];
      const name = typeof nutrient.name === 'string' ? nutrient.name.trim() : '';
      const unit = typeof nutrient.unit === 'string' ? nutrient.unit.trim() : '';
      if (!name || !unit) return [];
      return [{
        id: typeof nutrient.id === 'string' ? nutrient.id : null,
        name,
        unit,
        valuePer100g: readNonNegativeNumber(nutrient.valuePer100g ?? nutrient.value),
      }];
    })
    : [];
  const referenceAmount = readPositiveNumber(
    ingredient?.referenceAmount ?? ingredient?.quantityReference?.amount,
  );
  const referenceUnit = typeof ingredient?.referenceUnit === 'string'
    ? ingredient.referenceUnit
    : ingredient?.quantityReference?.unit;

  return {
    id: typeof ingredient?.id === 'string' && ingredient.id
      ? ingredient.id
      : `legacy-ingredient-${index}`,
    name: typeof ingredient?.name === 'string' ? ingredient.name : '',
    description: typeof ingredient?.description === 'string' ? ingredient.description : '',
    category: typeof ingredient?.category === 'string' ? ingredient.category : '',
    preparationState: typeof ingredient?.preparationState === 'string'
      ? ingredient.preparationState
      : '',
    amountGrams: String(ingredient?.amountGrams ?? ingredient?.amount ?? ''),
    referenceAmount,
    referenceUnit: typeof referenceUnit === 'string' && referenceUnit ? referenceUnit : null,
    nutritionPer100g: Object.fromEntries(
      nutrientFields.map(({ key }) => [key, readNonNegativeNumber(nutrition[key])]),
    ),
    additionalNutrients,
    source: source && typeof source === 'object'
      ? {
        type: typeof source.type === 'string' && source.type ? source.type : 'unverified',
        name: typeof source.name === 'string' && source.name.trim()
          ? source.name.trim()
          : 'Fonte não informada',
        reference: typeof source.reference === 'string' ? source.reference.trim() : '',
        verified: source.verified === true,
        recordId: typeof source.recordId === 'string' && source.recordId ? source.recordId : null,
        version: typeof source.version === 'string' && source.version ? source.version : null,
        url: typeof source.url === 'string' && source.url ? source.url : null,
        retrievedAt: typeof source.retrievedAt === 'string' && source.retrievedAt
          ? source.retrievedAt
          : null,
      }
      : {
        type: 'unverified',
        name: 'Fonte não informada',
        reference: '',
        verified: false,
        recordId: null,
        version: null,
        url: null,
        retrievedAt: null,
      },
  };
}

export function calculateIngredientNutrients(ingredient) {
  const normalized = normalizeIngredient(ingredient);
  const amount = readNonNegativeNumber(normalized.amountGrams);
  const validAmount = amount !== null && amount > 0;

  return Object.fromEntries(nutrientFields.map(({ key }) => {
    const per100g = normalized.nutritionPer100g[key];
    const available = validAmount && per100g !== null;
    return [
      key,
      {
        value: available ? (per100g * amount) / 100 : null,
        complete: available,
      },
    ];
  }));
}

function calculateNutrientTotals(ingredients) {
  return Object.fromEntries(nutrientFields.map(({ key }) => {
    let value = 0;
    let complete = ingredients.length > 0;

    for (const ingredient of ingredients) {
      const calculation = calculateIngredientNutrients(ingredient)[key];
      if (calculation.value === null) {
        complete = false;
      } else {
        value += calculation.value;
      }
    }

    return [key, { value, complete }];
  }));
}

function calculateDerivedNutrients(totals, divisor) {
  const validDivisor = readNonNegativeNumber(divisor);
  return Object.fromEntries(nutrientFields.map(({ key }) => {
    const total = totals[key];
    const valid = validDivisor !== null && validDivisor > 0;
    return [
      key,
      {
        value: valid && total.complete ? (total.value / validDivisor) : null,
        complete: valid && total.complete,
      },
    ];
  }));
}

function additionalNutrientKey(nutrient) {
  const identifier = nutrient.id || nutrient.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
  return `${identifier}:${nutrient.unit.toLocaleLowerCase('pt-BR')}`;
}

function calculateAdditionalNutrients(ingredients, finalWeightGrams, portionCount) {
  const nutrientMap = new Map();
  for (const ingredient of ingredients) {
    for (const nutrient of ingredient.additionalNutrients) {
      nutrientMap.set(additionalNutrientKey(nutrient), nutrient);
    }
  }

  const finalWeight = readPositiveNumber(finalWeightGrams);
  const portions = readPositiveInteger(portionCount);

  return Array.from(nutrientMap.entries()).map(([key, nutrient]) => {
    let value = 0;
    let complete = ingredients.length > 0;

    for (const ingredient of ingredients) {
      const ingredientNutrient = ingredient.additionalNutrients.find(
        (candidate) => additionalNutrientKey(candidate) === key,
      );
      const amount = readPositiveNumber(ingredient.amountGrams);
      if (!ingredientNutrient || ingredientNutrient.valuePer100g === null || amount === null) {
        complete = false;
      } else {
        value += (ingredientNutrient.valuePer100g * amount) / 100;
      }
    }

    const total = { value, complete };
    const per100g = {
      value: finalWeight && complete ? (value / finalWeight) * 100 : null,
      complete: Boolean(finalWeight && complete),
    };
    const perPortion = {
      value: portions && complete ? value / portions : null,
      complete: Boolean(portions && complete),
    };

    return {
      id: nutrient.id,
      name: nutrient.name,
      unit: nutrient.unit,
      total,
      per100g,
      perPortion,
    };
  });
}

export function calculateRecipeNutrition(ingredients, { finalWeightGrams, portionCount } = {}) {
  const normalizedIngredients = ingredients.map(normalizeIngredient);
  const totals = calculateNutrientTotals(normalizedIngredients);
  const finalWeight = readPositiveNumber(finalWeightGrams);
  const portions = readPositiveInteger(portionCount);
  const ingredientWeights = normalizedIngredients.map(
    (ingredient) => readPositiveNumber(ingredient.amountGrams),
  );

  return {
    totalIngredientWeightGrams: ingredientWeights.reduce((sum, amount) => sum + (amount || 0), 0),
    ingredientWeightComplete: ingredientWeights.length > 0
      && ingredientWeights.every((amount) => amount !== null),
    total: totals,
    per100g: calculateDerivedNutrients(totals, finalWeight ? finalWeight / 100 : null),
    perPortion: calculateDerivedNutrients(totals, portions),
    additionalNutrients: calculateAdditionalNutrients(
      normalizedIngredients,
      finalWeightGrams,
      portionCount,
    ),
  };
}

export function buildTechnicalSheetPayload({
  dishName,
  ingredients = [],
  finalWeightGrams = '',
  portionCount = '',
} = {}) {
  const normalizedIngredients = ingredients.map(normalizeIngredient);
  const nutrition = calculateRecipeNutrition(normalizedIngredients, {
    finalWeightGrams,
    portionCount,
  });

  return {
    schemaVersion: 1,
    dishName: typeof dishName === 'string' ? dishName : '',
    ingredients: normalizedIngredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name,
      description: ingredient.description,
      category: ingredient.category,
      preparationState: ingredient.preparationState || null,
      amountGrams: readPositiveNumber(ingredient.amountGrams),
      reference: ingredient.referenceAmount && ingredient.referenceUnit
        ? { amount: ingredient.referenceAmount, unit: ingredient.referenceUnit }
        : null,
      nutritionPer100g: ingredient.nutritionPer100g,
      additionalNutrients: ingredient.additionalNutrients,
      source: ingredient.source,
    })),
    preparation: {
      finalWeightGrams: readPositiveNumber(finalWeightGrams),
      portionCount: readPositiveInteger(portionCount),
      totalIngredientWeightGrams: nutrition.totalIngredientWeightGrams,
      ingredientWeightComplete: nutrition.ingredientWeightComplete,
    },
    nutrition,
  };
}
