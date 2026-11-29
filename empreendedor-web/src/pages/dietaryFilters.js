const FILTER_DEFINITIONS = [
  {
    restriction: 'Intolerância à lactose',
    label: 'Sem lactose',
    key: 'lactoseFree',
    allergens: ['Leite'],
  },
  {
    restriction: 'Doença celíaca',
    label: 'Sem glúten',
    key: 'glutenFree',
    allergens: ['Glúten'],
  },
  {
    restriction: 'Sensibilidade ao glúten',
    label: 'Sem glúten',
    key: 'glutenFree',
    allergens: ['Glúten'],
  },
  {
    restriction: 'Alergia à proteína do leite de vaca',
    label: 'Sem proteína do leite',
    key: 'milkFree',
    allergens: ['Leite'],
  },
  {
    restriction: 'Alergia a amendoim e castanhas',
    label: 'Sem amendoim e castanhas',
    key: 'nutsFree',
    allergens: ['Amendoim', 'Castanhas e nozes'],
  },
  {
    restriction: 'Alergia a frutos do mar',
    label: 'Sem frutos do mar',
    key: 'seafoodFree',
    allergens: ['Peixes', 'Crustáceos', 'Moluscos'],
  },
  {
    restriction: 'Alergia a ovos',
    label: 'Sem ovos',
    key: 'eggFree',
    allergens: ['Ovos'],
  },
  {
    restriction: 'Alergia à soja',
    label: 'Sem soja',
    key: 'soyFree',
    allergens: ['Soja'],
  },
  {
    restriction: 'Diabetes',
    label: 'Adequado para diabetes',
    key: 'diabeticFriendly',
  },
  {
    restriction: 'Hipertensão',
    label: 'Baixo sódio',
    key: 'lowSodium',
  },
  {
    restriction: 'Vegetarianismo',
    label: 'Vegetariano',
    key: 'vegetarian',
    allergens: ['Peixes', 'Crustáceos', 'Moluscos'],
  },
  {
    restriction: 'Veganismo',
    label: 'Vegano',
    key: 'vegan',
    allergens: ['Leite', 'Ovos', 'Peixes', 'Crustáceos', 'Moluscos'],
  },
  {
    restriction: 'Alimentação Kosher',
    label: 'Kosher',
    key: 'kosher',
  },
  {
    restriction: 'Alimentação Halal',
    label: 'Halal',
    key: 'halal',
  },
  {
    restriction: 'Restrição a sódio',
    label: 'Baixo sódio',
    key: 'lowSodium',
  },
  {
    restriction: 'Restrição a açúcar',
    label: 'Sem açúcar',
    key: 'sugarFree',
  },
  {
    restriction: 'Intolerância a Frutose',
    label: 'Baixo teor de frutose',
    key: 'lowFructose',
  },
  {
    restriction: 'Alergia a corantes artificiais',
    label: 'Sem corantes artificiais',
    key: 'artificialColorsFree',
  },
  {
    restriction: 'Alergia a conservantes',
    label: 'Sem conservantes',
    key: 'preservativesFree',
    allergens: ['Sulfitos'],
  },
];

const LABEL_ALIASES = new Map([
  ...FILTER_DEFINITIONS.map(({ restriction, label }) => [restriction, label]),
  ['Baixo sódio', 'Baixo sódio'],
  ['Sem açúcar', 'Sem açúcar'],
  ['Sem glúten', 'Sem glúten'],
  ['Sem lactose', 'Sem lactose'],
  ['Sem proteína do leite', 'Sem proteína do leite'],
  ['Sem amendoim e castanhas', 'Sem amendoim e castanhas'],
  ['Sem frutos do mar', 'Sem frutos do mar'],
  ['Sem ovos', 'Sem ovos'],
  ['Sem soja', 'Sem soja'],
  ['Vegano', 'Vegano'],
  ['Vegetariano', 'Vegetariano'],
  ['Kosher', 'Kosher'],
  ['Halal', 'Halal'],
  ['Low Carb', 'Low Carb'],
  ['Proteico', 'Proteico'],
]);

const ALLERGEN_NAMES = [
  'Glúten',
  'Leite',
  'Ovos',
  'Peixes',
  'Crustáceos',
  'Moluscos',
  'Amendoim',
  'Castanhas e nozes',
  'Soja',
  'Gergelim',
  'Mostarda',
  'Aipo',
  'Sulfitos',
  'Tremoço',
];

function isAllergenUnsafe(allergen, allergenStates = {}) {
  return allergenStates[allergen] === 1 || allergenStates[allergen] === 2;
}

export function getDietaryFilterLabels(restrictions = []) {
  const labels = new Set();
  restrictions.forEach((restriction) => {
    const label = LABEL_ALIASES.get(restriction);
    if (label) labels.add(label);
  });
  return [...labels];
}

export function getDietaryFilterStyle(label) {
  const styles = {
    'Adequado para diabetes': { backgroundColor: '#f4c7df', color: '#b83278' },
    'Baixo sódio': { backgroundColor: '#ffb246', color: '#7a4300' },
    'Baixo teor de frutose': { backgroundColor: '#fff0bd', color: '#856400' },
    Halal: { backgroundColor: '#d8f0df', color: '#2f7537' },
    Kosher: { backgroundColor: '#dce8f8', color: '#155194' },
    'Sem açúcar': { backgroundColor: '#fff0bd', color: '#856400' },
    'Sem amendoim e castanhas': { backgroundColor: '#dff1c7', color: '#48732e' },
    'Sem conservantes': { backgroundColor: '#e8e8f7', color: '#51518a' },
    'Sem corantes artificiais': { backgroundColor: '#f3e5ff', color: '#7440a0' },
    'Sem frutos do mar': { backgroundColor: '#dceefa', color: '#286b8d' },
    'Sem glúten': { backgroundColor: '#dff1d7', color: '#37833b' },
    'Sem lactose': { backgroundColor: '#e8e8e8', color: '#666666' },
    'Sem ovos': { backgroundColor: '#fff0d9', color: '#9a5c00' },
    'Sem proteína do leite': { backgroundColor: '#e8e8e8', color: '#666666' },
    'Sem soja': { backgroundColor: '#e5f0d7', color: '#4d7131' },
    'Vegano': { backgroundColor: '#d7efd8', color: '#2f7537' },
    'Vegetariano': { backgroundColor: '#ddf1ff', color: '#2380a8' },
    'Low Carb': { backgroundColor: '#ffead8', color: '#a65b1a' },
    Proteico: { backgroundColor: '#f4c7df', color: '#b83278' },
    'Filtros não informados': { backgroundColor: '#eaeaea', color: '#555555' },
  };
  return styles[label] || { backgroundColor: '#e8f0fa', color: '#155194' };
}

export function getDietaryTagConflicts(restrictions = [], allergenStates = {}) {
  return FILTER_DEFINITIONS
    .filter(({ restriction, allergens = [] }) =>
      restrictions.includes(restriction) &&
      allergens.some((allergen) => isAllergenUnsafe(allergen, allergenStates)),
    )
    .map(({ restriction, label }) => `${label} (${restriction})`);
}

export function buildDietaryCompatibility(
  restrictions = [],
  allergenStates = {},
  allergenReviewComplete = false,
) {
  const compatibility = {};
  const selectedRestrictions = new Set(restrictions);

  FILTER_DEFINITIONS.forEach(({ restriction, label, key, allergens = [] }) => {
    if (
      (selectedRestrictions.has(restriction) ||
        selectedRestrictions.has(label)) &&
      !allergens.some((allergen) => isAllergenUnsafe(allergen, allergenStates))
    ) {
      compatibility[key] = true;
    }
  });

  compatibility.crossContaminationSafe =
    allergenReviewComplete &&
    ALLERGEN_NAMES.every((allergen) => allergenStates[allergen] === 3);

  return compatibility;
}
