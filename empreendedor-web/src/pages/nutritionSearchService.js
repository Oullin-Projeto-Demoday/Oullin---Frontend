import { nutrientFields, preparationStates } from './nutritionCalculations.js';

const preparationAliases = {
  raw: ['cru', 'crua', 'in natura'],
  boiled: ['cozido', 'cozida', 'cozidos', 'cozidas'],
  baked: ['assado', 'assada', 'assados', 'assadas'],
  grilled: ['grelhado', 'grelhada', 'grelhados', 'grelhadas'],
  fried: ['frito', 'frita', 'fritos', 'fritas'],
  steamed: ['vapor', 'no vapor'],
};

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferPreparationState(query) {
  const normalizedQuery = normalizeText(query);
  return Object.entries(preparationAliases).find(([, aliases]) => (
    aliases.some((alias) => normalizedQuery.includes(normalizeText(alias)))
  ))?.[0] || '';
}

function getPreparationLabel(value) {
  return preparationStates.find((state) => state.value === value)?.label || '';
}

function validateProviderFood(food, provider) {
  const providerName = provider.name || provider.id || 'nutricional';
  if (
    !food
    || typeof food !== 'object'
    || typeof food.name !== 'string'
    || !food.name.trim()
    || !food.source
    || typeof food.source.type !== 'string'
    || !food.source.type.trim()
    || typeof food.source.name !== 'string'
    || !food.source.name.trim()
    || typeof food.source.reference !== 'string'
    || !food.source.reference.trim()
    || !food.nutritionPer100g
    || typeof food.nutritionPer100g !== 'object'
    || !(
      (typeof food.source.recordId === 'string' && food.source.recordId.trim())
      || (typeof food.id === 'string' && food.id.trim())
    )
  ) {
    throw new Error(`O provedor ${providerName} retornou um alimento sem nome, referência ou nutrientes normalizados por 100 g.`);
  }
  for (const { key, label } of nutrientFields) {
    const value = food.nutritionPer100g[key];
    if (value !== null && value !== undefined && (
      typeof value !== 'number' || !Number.isFinite(value) || value < 0
    )) {
      throw new Error(`O provedor ${providerName} retornou valor inválido para ${label}.`);
    }
  }
  if (food.additionalNutrients !== undefined && !Array.isArray(food.additionalNutrients)) {
    throw new Error(`O provedor ${providerName} retornou nutrientes adicionais em formato inválido.`);
  }
  for (const nutrient of food.additionalNutrients || []) {
    if (
      !nutrient
      || typeof nutrient.name !== 'string'
      || !nutrient.name.trim()
      || typeof nutrient.unit !== 'string'
      || !nutrient.unit.trim()
      || typeof nutrient.valuePer100g !== 'number'
      || !Number.isFinite(nutrient.valuePer100g)
      || nutrient.valuePer100g < 0
    ) {
      throw new Error(`O provedor ${providerName} retornou um nutriente adicional inválido.`);
    }
  }
}

export function scoreFoodMatch(query, food, requestedPreparation = '') {
  const inferredPreparation = inferPreparationState(query);
  const targetPreparation = requestedPreparation || inferredPreparation;
  const preparationConflict = Boolean(
    requestedPreparation
    && inferredPreparation
    && requestedPreparation !== inferredPreparation,
  );
  const preparationTerms = Object.values(preparationAliases).flat().map(normalizeText);
  const queryTokens = normalizeText(query)
    .split(' ')
    .filter((token) => token && !preparationTerms.includes(token));
  const foodTokens = new Set(
    normalizeText(`${food.name} ${food.description} ${food.category || ''}`).split(' ').filter(Boolean),
  );
  const matchingTokens = queryTokens.filter((token) => foodTokens.has(token));
  const textScore = queryTokens.length
    ? matchingTokens.length / queryTokens.length
    : (normalizeText(food.name) ? 1 : 0);
  const stateMatches = !preparationConflict
    && (!targetPreparation || food.preparationState === targetPreparation);
  let matchLabel;
  if (preparationConflict) {
    matchLabel = 'Filtro de preparo incompatível com o texto pesquisado';
  } else if (targetPreparation && !stateMatches) {
    matchLabel = `Preparo diferente: ${getPreparationLabel(food.preparationState) || 'não informado'}`;
  } else if (textScore >= 0.99) {
    matchLabel = 'Correspondência textual forte';
  } else if (textScore >= 0.5) {
    matchLabel = 'Correspondência textual parcial';
  } else {
    matchLabel = 'Correspondência textual baixa';
  }

  return {
    score: textScore,
    requestedPreparation: targetPreparation || null,
    stateMatches,
    preparationConflict,
    label: matchLabel,
  };
}

export function searchLocalIngredientCatalog(
  catalog,
  query,
  preparationState = '',
  category = '',
) {
  const normalizedQuery = normalizeText(query);
  const normalizedCategory = normalizeText(category);
  if (!normalizedQuery && !normalizedCategory) return [];

  return catalog
    .map((food) => ({ ...food, match: scoreFoodMatch(query, food, preparationState) }))
    .filter((food) => (
      (!normalizedQuery || food.match.score > 0)
      && (!normalizedCategory || normalizeText(food.category).includes(normalizedCategory))
    ))
    .sort((left, right) => (
      Number(right.match.stateMatches) - Number(left.match.stateMatches)
      || right.match.score - left.match.score
      || left.name.localeCompare(right.name, 'pt-BR')
    ));
}

export async function searchNutritionSources({
  query,
  preparationState = '',
  providers = [],
} = {}) {
  const normalizedQuery = typeof query === 'string' ? query.trim() : '';
  if (!normalizedQuery) {
    return { status: 'idle', results: [], message: 'Informe um alimento para pesquisar.' };
  }

  const orderedProviders = [...providers]
    .filter((provider) => provider && typeof provider.search === 'function')
    .sort((left, right) => {
      const leftPriority = Number.isFinite(left.priority)
        ? left.priority
        : (left.id === 'tbca' ? 0 : 100);
      const rightPriority = Number.isFinite(right.priority)
        ? right.priority
        : (right.id === 'tbca' ? 0 : 100);
      return leftPriority - rightPriority;
    });
  let configuredProviderCount = 0;

  for (const provider of orderedProviders) {
    const response = await provider.search({
      query: normalizedQuery,
      preparationState: preparationState || inferPreparationState(normalizedQuery) || null,
    });

    if (response?.status === 'not-configured' || response?.status === 'idle') continue;
    configuredProviderCount += 1;

    if (!Array.isArray(response?.results)) {
      throw new Error(`O provedor ${provider.name || provider.id || 'nutricional'} retornou um formato inválido.`);
    }

    if (response.results.length) {
      const results = response.results.map((food) => {
        validateProviderFood(food, provider);
        return {
          ...food,
          providerId: provider.id || food.source.type || 'nutrition-provider',
          match: scoreFoodMatch(normalizedQuery, food, preparationState),
        };
      });
      return {
        status: 'found',
        results,
        providerId: provider.id || null,
        message: '',
      };
    }
  }

  return configuredProviderCount
    ? { status: 'not-found', results: [], message: 'Nenhuma correspondência foi encontrada nas fontes conectadas.' }
    : { status: 'not-configured', results: [], message: 'Nenhuma fonte nutricional automatizada está conectada.' };
}
