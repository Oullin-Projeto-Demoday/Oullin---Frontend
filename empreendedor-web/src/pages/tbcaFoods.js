import { nutrientFields } from './nutritionCalculations.js';

export function normalizeTbcaFoodResult(food) {
  if (!food || typeof food !== 'object' || typeof food.id !== 'string' || !food.id.trim()) {
    throw new Error('Um resultado nutricional não contém um identificador estável.');
  }
  if (typeof food.name !== 'string' || !food.name.trim()) {
    throw new Error('Um resultado nutricional não contém o nome do alimento.');
  }
  const sourceReference = food?.source?.reference === null || food?.source?.reference === undefined
    ? ''
    : String(food.source.reference).trim();
  if (!food.source || typeof food.source !== 'object' || !sourceReference) {
    throw new Error(`O resultado "${food.name}" não contém uma referência de origem.`);
  }

  const nutrition = food.nutritionPer100g || {};
  const nutritionPer100g = Object.fromEntries(nutrientFields.map(({ key, label }) => {
    const value = nutrition[key];
    if (value === null || value === undefined || value === '') return [key, null];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new Error(`O resultado "${food.name}" contém um valor inválido para ${label}.`);
    }
    return [key, value];
  }));
  const additionalNutrients = Array.isArray(food.additionalNutrients)
    ? food.additionalNutrients.flatMap((nutrient) => {
      const value = Number(nutrient?.valuePer100g ?? nutrient?.value);
      if (
        !nutrient
        || typeof nutrient.name !== 'string'
        || !nutrient.name.trim()
        || typeof nutrient.unit !== 'string'
        || !nutrient.unit.trim()
        || !Number.isFinite(value)
        || value < 0
      ) return [];
      return [{
        id: typeof nutrient.id === 'string' ? nutrient.id : null,
        name: nutrient.name.trim(),
        unit: nutrient.unit.trim(),
        valuePer100g: value,
      }];
    })
    : [];
  const referenceAmount = Number(food.referenceAmount ?? food.quantityReference?.amount ?? 100);
  const referenceUnit = food.referenceUnit || food.quantityReference?.unit || 'g';

  return {
    id: food.id.trim(),
    name: food.name.trim(),
    description: typeof food.description === 'string' ? food.description : '',
    preparationState: typeof food.preparationState === 'string' ? food.preparationState : '',
    referenceAmount: Number.isFinite(referenceAmount) && referenceAmount > 0 ? referenceAmount : 100,
    referenceUnit: typeof referenceUnit === 'string' && referenceUnit ? referenceUnit : 'g',
    nutritionPer100g,
    additionalNutrients,
    source: {
      type: 'tbca',
      name: typeof food.source.name === 'string' && food.source.name.trim()
        ? food.source.name.trim()
        : 'TBCA',
      reference: sourceReference,
      verified: food.source.verified === true,
      recordId: typeof food.source.recordId === 'string' ? food.source.recordId : food.id.trim(),
      version: typeof food.source.version === 'string' ? food.source.version : null,
      url: typeof food.source.url === 'string' ? food.source.url : null,
      retrievedAt: typeof food.source.retrievedAt === 'string' ? food.source.retrievedAt : null,
    },
  };
}

/**
 * An authorized provider may be injected later. It receives the food query
 * and preparation state and must return records with source references and
 * nutrient values per 100 g. No endpoint or local TBCA dataset is assumed.
 */
export async function searchTbcaFoods({ query, preparationState, adapter } = {}) {
  const normalizedQuery = typeof query === 'string' ? query.trim() : '';
  if (!normalizedQuery) {
    return {
      status: 'idle',
      results: [],
      message: 'Digite o nome ou a descrição do alimento para pesquisar.',
    };
  }

  if (typeof adapter !== 'function') {
    return {
      status: 'not-configured',
      results: [],
      message: 'A busca automática na TBCA não está conectada. Nenhum dado foi consultado.',
    };
  }

  const results = await adapter({
    query: normalizedQuery,
    preparationState: preparationState || null,
  });

  if (!Array.isArray(results)) {
    throw new Error('O provedor nutricional retornou resultados em um formato inválido.');
  }

  return { status: 'ready', results: results.map(normalizeTbcaFoodResult), message: '' };
}
