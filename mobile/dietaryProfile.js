const RESTRICTION_RULES = [
  ['alimentacao kosher', 'kosher', 'Kosher'],
  ['alimentacao halal', 'halal', 'Halal'],
  ['restricao a sodio', 'lowSodium', 'Baixo sódio'],
  ['intolerancia a lactose', 'lactoseFree', 'Sem lactose', true],
  ['sensibilidade ao gluten', 'glutenFree', 'Sem glúten', true],
  ['alergia a proteina do leite de vaca', 'milkFree', 'Sem proteína do leite', true],
  ['alergia a amendoim e castanhas', 'nutsFree', 'Sem amendoim e castanhas', true],
  ['alergia a frutos do mar', 'seafoodFree', 'Sem frutos do mar', true],
  ['alergia a ovos', 'eggFree', 'Sem ovos', true],
  ['alergia a soja', 'soyFree', 'Sem soja', true],
  ['doenca celiaca', 'glutenFree', 'Sem glúten', true],
  ['diabetes', 'diabeticFriendly', 'Adequado para diabetes'],
  ['hipertensao', 'lowSodium', 'Baixo sódio'],
  ['vegetarianismo', 'vegetarian', 'Vegetariano'],
  ['veganismo', 'vegan', 'Vegano'],
  ['restricao a acucar', 'sugarFree', 'Sem açúcar'],
  ['intolerancia a frutose', 'lowFructose', 'Baixo teor de frutose', true],
  ['alergia a corantes artificiais', 'artificialColorsFree', 'Sem corantes artificiais', true],
  ['alergia a conservantes', 'preservativesFree', 'Sem conservantes', true],
];

const FILTER_LABELS_BY_KEY = {
  vegan: 'Vegano',
  vegetarian: 'Vegetariano',
  glutenFree: 'Sem glúten',
  lactoseFree: 'Sem lactose',
  milkFree: 'Sem proteína do leite',
  nutsFree: 'Sem amendoim e castanhas',
  seafoodFree: 'Sem frutos do mar',
  eggFree: 'Sem ovos',
  soyFree: 'Sem soja',
  diabeticFriendly: 'Adequado para diabetes',
  lowSodium: 'Baixo sódio',
  sugarFree: 'Sem açúcar',
  lowFructose: 'Baixo teor de frutose',
  kosher: 'Kosher',
  halal: 'Halal',
  artificialColorsFree: 'Sem corantes artificiais',
  preservativesFree: 'Sem conservantes',
  crossContaminationSafe: 'Sem contaminação cruzada',
};

const FILTER_LABEL_ALIASES = new Map([
  ['alimentacao kosher', 'Kosher'],
  ['alimentacao halal', 'Halal'],
  ['alergia a amendoim e castanhas', 'Sem amendoim e castanhas'],
  ['alergia a conservantes', 'Sem conservantes'],
  ['alergia a corantes artificiais', 'Sem corantes artificiais'],
  ['alergia a frutos do mar', 'Sem frutos do mar'],
  ['alergia a ovos', 'Sem ovos'],
  ['alergia a soja', 'Sem soja'],
  ['alergia a proteina do leite de vaca', 'Sem proteína do leite'],
  ['baixo teor de frutose', 'Baixo teor de frutose'],
  ['doenca celiaca', 'Sem glúten'],
  ['diabetes', 'Adequado para diabetes'],
  ['hipertensao', 'Baixo sódio'],
  ['intolerancia a frutose', 'Baixo teor de frutose'],
  ['intolerancia a lactose', 'Sem lactose'],
  ['restricao a acucar', 'Sem açúcar'],
  ['restricao a sodio', 'Baixo sódio'],
  ['sensibilidade ao gluten', 'Sem glúten'],
  ['sem acucar', 'Sem açúcar'],
  ['sem amendoim e castanhas', 'Sem amendoim e castanhas'],
  ['sem conservantes', 'Sem conservantes'],
  ['sem contaminacao cruzada', 'Sem contaminação cruzada'],
  ['sem corantes artificiais', 'Sem corantes artificiais'],
  ['sem frutos do mar', 'Sem frutos do mar'],
  ['sem gluten', 'Sem glúten'],
  ['sem lactose', 'Sem lactose'],
  ['sem ovos', 'Sem ovos'],
  ['sem proteina do leite', 'Sem proteína do leite'],
  ['sem soja', 'Sem soja'],
  ['vegetariano', 'Vegetariano'],
  ['vegetarianismo', 'Vegetariano'],
  ['vegano', 'Vegano'],
  ['veganismo', 'Vegano'],
  ['adequado para diabetes', 'Adequado para diabetes'],
  ['baixo sodio', 'Baixo sódio'],
  ['low carb', 'Low Carb'],
  ['proteico', 'Proteico'],
]);

const FILTER_KEYS_BY_LABEL = new Map(
  Object.entries(FILTER_LABELS_BY_KEY).map(([key, label]) => [
    normalizeLabel(label),
    key,
  ]),
);

const FAVORITE_TERMS = {
  'pao frances': ['pao frances', 'pao de queijo', 'pao de forma', 'sanduiche', 'lanche'],
  pizza: ['pizza'],
  bolo: ['bolo', 'brownie', 'donut', 'sobremesa', 'doces'],
  'salgadinho de festa': ['salgadinho', 'pastel', 'porcao'],
  chocolate: ['chocolate', 'brigadeiro', 'brownie', 'bolo', 'sobremesa'],
  'massa folhada': ['massa', 'pastel', 'lasanha'],
  sorvete: ['sorvete', 'sobremesa', 'doces'],
  'molho de tomate': ['molho de tomate', 'pizza', 'massa'],
  'bolacha recheada': ['bolacha', 'biscoito', 'doces'],
  'pao de forma': ['pao de forma', 'sanduiche', 'lanche'],
  hamburguer: ['hamburguer', 'burger'],
  'comida japonesa': ['sushi', 'japonesa', 'combinado'],
  sobremesas: ['sobremesa', 'doces', 'bolo', 'sorvete'],
  cerveja: ['cerveja', 'bebidas'],
  queijo: ['queijo', 'pizza', 'pastel'],
  iogurte: ['iogurte', 'laticinio'],
  'pratos congelados': ['marmita', 'congelado', 'refeicao'],
  'doces de festa': ['doce', 'brigadeiro', 'bolo', 'sobremesa'],
  'pao de queijo': ['pao de queijo', 'pao'],
};

export function normalizeDietaryTerm(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function getSensitivityByRestriction(profileSelections) {
  const sensitivity = profileSelections.sensitivity || {};
  if (Array.isArray(sensitivity)) {
    return {
      globalSevere: sensitivity.some((level) =>
        normalizeDietaryTerm(level).startsWith('severa'),
      ),
      values: {},
    };
  }

  const values = Object.entries(sensitivity).reduce((result, [restriction, level]) => {
    result[normalizeDietaryTerm(restriction)] = normalizeDietaryTerm(level);
    return result;
  }, {});
  return { globalSevere: false, values };
}

export function getDietaryProfileRules(profileSelections = {}) {
  const restrictions = Array.isArray(profileSelections.restrictions)
    ? profileSelections.restrictions.map(normalizeDietaryTerm)
    : [];
  const sensitivity = getSensitivityByRestriction(profileSelections);
  const rules = [];
  let hasSevereFoodRisk = false;

  RESTRICTION_RULES.forEach(([restriction, key, label, safetyCritical]) => {
    if (!restrictions.includes(restriction)) return;
    if (!rules.some((rule) => rule.key === key)) rules.push({ key, label });
    const level = sensitivity.values[restriction];
    if (
      safetyCritical &&
      (restriction === 'doenca celiaca' ||
        sensitivity.globalSevere ||
        level?.startsWith('severa'))
    ) {
      hasSevereFoodRisk = true;
    }
  });

  const crossContamination = Array.isArray(profileSelections.crossContamination)
    ? profileSelections.crossContamination.map(normalizeDietaryTerm)
    : [];
  if (
    hasSevereFoodRisk ||
    crossContamination.includes('sim zero tracos')
  ) {
    rules.push({ key: 'crossContaminationSafe', label: 'Sem contaminação cruzada' });
  }

  return rules;
}

export function isFoodCompatibleWithProfile(food, rules) {
  const compatibility = getFoodCompatibility(food);
  return rules.every((rule) => compatibility[rule.key] === true);
}

export function getFoodProfileCompatibility(food, rules) {
  if (!rules.length) return 'unfiltered';

  const compatibility = getFoodCompatibility(food);
  if (rules.some((rule) => compatibility[rule.key] === false)) {
    return 'incompatible';
  }
  if (rules.every((rule) => compatibility[rule.key] === true)) {
    return 'compatible';
  }
  return 'unconfirmed';
}

function getFoodCompatibility(food) {
  const compatibility = { ...(food?.dietaryCompatibility || {}) };
  [
    ...(Array.isArray(food?.filters) ? food.filters : []),
    ...(Array.isArray(food?.dietaryTags) ? food.dietaryTags : []),
  ].forEach((value) => {
    const label = FILTER_LABEL_ALIASES.get(normalizeDietaryTerm(value));
    const key = FILTER_KEYS_BY_LABEL.get(normalizeLabel(label));
    if (key) compatibility[key] = true;
  });
  return compatibility;
}

export function filterMealsForProfile(meals, rules) {
  if (!rules.length) return meals;
  return meals.filter((meal) => isFoodCompatibleWithProfile(meal, rules));
}

export function prioritizeMealsForProfile(meals, rules) {
  if (!Array.isArray(meals) || !rules.length) return meals || [];

  const rank = {
    compatible: 0,
    unconfirmed: 1,
    incompatible: 2,
  };

  return meals
    .map((meal, index) => ({
      compatibility: getFoodProfileCompatibility(meal, rules),
      index,
      meal,
    }))
    .sort((left, right) => (
      rank[left.compatibility] - rank[right.compatibility] || left.index - right.index
    ))
    .map(({ meal }) => meal);
}

export function getDietaryFilterLabels(food = {}) {
  const labels = new Set();
  const suppliedLabels = [
    ...(Array.isArray(food.filters) ? food.filters : []),
    ...(Array.isArray(food.dietaryTags) ? food.dietaryTags : []),
  ];

  suppliedLabels.forEach((value) => {
    const label = FILTER_LABEL_ALIASES.get(normalizeDietaryTerm(value));
    if (label) labels.add(label);
  });

  Object.entries(food.dietaryCompatibility || {}).forEach(([key, isCompatible]) => {
    if (isCompatible && FILTER_LABELS_BY_KEY[key]) {
      labels.add(FILTER_LABELS_BY_KEY[key]);
    }
  });

  return [...labels];
}

function normalizeLabel(value) {
  return normalizeDietaryTerm(value);
}

export function orderFoodsByFavorites(foods, favorites = []) {
  if (!Array.isArray(favorites) || favorites.length === 0) return foods;

  const normalizedFavorites = favorites.map(normalizeDietaryTerm);
  return foods
    .map((food, index) => {
      const searchableText = normalizeDietaryTerm([
        food.name,
        food.detailName,
        food.detail,
        food.description,
        food.category,
      ].filter(Boolean).join(' '));
      const favoriteIndex = normalizedFavorites.findIndex((favorite) => {
        const terms = FAVORITE_TERMS[favorite] || [favorite];
        return terms.some((term) => searchableText.includes(term));
      });
      return { favoriteIndex, food, index };
    })
    .sort((first, second) => {
      const firstRank = first.favoriteIndex === -1
        ? Number.MAX_SAFE_INTEGER
        : first.favoriteIndex;
      const secondRank = second.favoriteIndex === -1
        ? Number.MAX_SAFE_INTEGER
        : second.favoriteIndex;
      return firstRank - secondRank || first.index - second.index;
    })
    .map(({ food }) => food);
}
