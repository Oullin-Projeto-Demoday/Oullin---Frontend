const demoSource = {
  type: 'demo-simulated',
  name: 'Dados simulados para demonstração acadêmica',
  reference: 'Valores plausíveis simulados; não são dados oficiais.',
  verified: false,
  version: '1.0',
};

function createDemoFood({
  id,
  name,
  description,
  category,
  preparationState,
  nutritionPer100g,
}) {
  return {
    id: `demo-${id}`,
    name,
    description,
    category,
    preparationState,
    referenceAmount: 100,
    referenceUnit: 'g',
    nutritionPer100g,
    source: {
      ...demoSource,
      recordId: `DEMO-${id.toUpperCase()}`,
    },
  };
}

export const demoIngredientCategories = [
  'Cereais e tubérculos',
  'Leguminosas',
  'Carnes e ovos',
  'Verduras e legumes',
  'Frutas',
  'Laticínios',
  'Óleos e temperos',
];

export const demoIngredientFoods = [
  createDemoFood({
    id: 'arroz-branco-cru',
    name: 'Arroz branco cru',
    description: 'Grão seco, antes do cozimento.',
    category: 'Cereais e tubérculos',
    preparationState: 'raw',
    nutritionPer100g: {
      energyKcal: 360, carbohydratesG: 79, proteinG: 7, totalFatG: 0.7,
      saturatedFatG: 0.2, fiberG: 1.3, sugarsG: 0.2, sodiumMg: 2,
    },
  }),
  createDemoFood({
    id: 'arroz-branco-cozido',
    name: 'Arroz branco cozido',
    description: 'Arroz preparado em água, sem óleo adicionado.',
    category: 'Cereais e tubérculos',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 130, carbohydratesG: 28.2, proteinG: 2.7, totalFatG: 0.3,
      saturatedFatG: 0.1, fiberG: 0.4, sugarsG: 0.1, sodiumMg: 1,
    },
  }),
  createDemoFood({
    id: 'arroz-integral-cozido',
    name: 'Arroz integral cozido',
    description: 'Grãos integrais preparados em água.',
    category: 'Cereais e tubérculos',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 123, carbohydratesG: 25.6, proteinG: 2.7, totalFatG: 1,
      saturatedFatG: 0.3, fiberG: 1.8, sugarsG: 0.2, sodiumMg: 2,
    },
  }),
  createDemoFood({
    id: 'feijao-carioca-cozido',
    name: 'Feijão carioca cozido',
    description: 'Grãos cozidos, com caldo.',
    category: 'Leguminosas',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 76, carbohydratesG: 13.6, proteinG: 4.8, totalFatG: 0.5,
      saturatedFatG: 0.1, fiberG: 8.5, sugarsG: 0.3, sodiumMg: 2,
    },
  }),
  createDemoFood({
    id: 'feijao-preto-cozido',
    name: 'Feijão preto cozido',
    description: 'Grãos cozidos, com caldo.',
    category: 'Leguminosas',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 77, carbohydratesG: 14, proteinG: 4.5, totalFatG: 0.5,
      saturatedFatG: 0.1, fiberG: 8.4, sugarsG: 0.3, sodiumMg: 2,
    },
  }),
  createDemoFood({
    id: 'frango-grelhado',
    name: 'Peito de frango grelhado',
    description: 'Peito sem pele, preparado na grelha.',
    category: 'Carnes e ovos',
    preparationState: 'grilled',
    nutritionPer100g: {
      energyKcal: 165, carbohydratesG: 0, proteinG: 31, totalFatG: 3.6,
      saturatedFatG: 1, fiberG: 0, sugarsG: 0, sodiumMg: 74,
    },
  }),
  createDemoFood({
    id: 'carne-bovina-grelhada',
    name: 'Carne bovina magra grelhada',
    description: 'Corte magro preparado na grelha, sem molho.',
    category: 'Carnes e ovos',
    preparationState: 'grilled',
    nutritionPer100g: {
      energyKcal: 217, carbohydratesG: 0, proteinG: 26, totalFatG: 12,
      saturatedFatG: 4.5, fiberG: 0, sugarsG: 0, sodiumMg: 60,
    },
  }),
  createDemoFood({
    id: 'ovo-cozido',
    name: 'Ovo de galinha cozido',
    description: 'Ovo inteiro cozido sem adição de sal.',
    category: 'Carnes e ovos',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 155, carbohydratesG: 1.1, proteinG: 13, totalFatG: 10.6,
      saturatedFatG: 3.3, fiberG: 0, sugarsG: 1.1, sodiumMg: 124,
    },
  }),
  createDemoFood({
    id: 'batata-cozida',
    name: 'Batata inglesa cozida',
    description: 'Batata sem casca cozida em água.',
    category: 'Cereais e tubérculos',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 87, carbohydratesG: 20.1, proteinG: 1.9, totalFatG: 0.1,
      saturatedFatG: 0, fiberG: 1.8, sugarsG: 0.9, sodiumMg: 4,
    },
  }),
  createDemoFood({
    id: 'pure-batata',
    name: 'Purê de batata',
    description: 'Purê demonstrativo preparado com batata, leite e manteiga.',
    category: 'Cereais e tubérculos',
    preparationState: 'other',
    nutritionPer100g: {
      energyKcal: 125, carbohydratesG: 17.5, proteinG: 2.1, totalFatG: 5.3,
      saturatedFatG: 2.4, fiberG: 1.6, sugarsG: 1.7, sodiumMg: 115,
    },
  }),
  createDemoFood({
    id: 'cebolinha-temperos',
    name: 'Cebolinha e temperos',
    description: 'Mistura demonstrativa de ervas frescas e temperos.',
    category: 'Óleos e temperos',
    preparationState: 'other',
    nutritionPer100g: {
      energyKcal: 36, carbohydratesG: 7.3, proteinG: 1.8, totalFatG: 0.4,
      saturatedFatG: 0.1, fiberG: 2.5, sugarsG: 2.4, sodiumMg: 45,
    },
  }),
  createDemoFood({
    id: 'cenoura-cozida',
    name: 'Cenoura cozida',
    description: 'Cenoura preparada em água.',
    category: 'Verduras e legumes',
    preparationState: 'boiled',
    nutritionPer100g: {
      energyKcal: 35, carbohydratesG: 8.2, proteinG: 0.8, totalFatG: 0.2,
      saturatedFatG: 0, fiberG: 3, sugarsG: 3.5, sodiumMg: 58,
    },
  }),
  createDemoFood({
    id: 'brocolis-vapor',
    name: 'Brócolis no vapor',
    description: 'Floretes preparados no vapor, sem sal.',
    category: 'Verduras e legumes',
    preparationState: 'steamed',
    nutritionPer100g: {
      energyKcal: 35, carbohydratesG: 7.2, proteinG: 2.4, totalFatG: 0.4,
      saturatedFatG: 0.1, fiberG: 3.3, sugarsG: 1.4, sodiumMg: 41,
    },
  }),
  createDemoFood({
    id: 'tomate-cru',
    name: 'Tomate cru',
    description: 'Tomate fresco, sem tempero.',
    category: 'Verduras e legumes',
    preparationState: 'raw',
    nutritionPer100g: {
      energyKcal: 18, carbohydratesG: 3.9, proteinG: 0.9, totalFatG: 0.2,
      saturatedFatG: 0, fiberG: 1.2, sugarsG: 2.6, sodiumMg: 5,
    },
  }),
  createDemoFood({
    id: 'banana-crua',
    name: 'Banana crua',
    description: 'Banana fresca, sem casca.',
    category: 'Frutas',
    preparationState: 'raw',
    nutritionPer100g: {
      energyKcal: 89, carbohydratesG: 22.8, proteinG: 1.1, totalFatG: 0.3,
      saturatedFatG: 0.1, fiberG: 2.6, sugarsG: 12.2, sodiumMg: 1,
    },
  }),
  createDemoFood({
    id: 'leite-integral',
    name: 'Leite integral',
    description: 'Leite fluido integral pasteurizado.',
    category: 'Laticínios',
    preparationState: 'other',
    nutritionPer100g: {
      energyKcal: 61, carbohydratesG: 4.8, proteinG: 3.2, totalFatG: 3.3,
      saturatedFatG: 1.9, fiberG: 0, sugarsG: 5, sodiumMg: 43,
    },
  }),
  createDemoFood({
    id: 'azeite',
    name: 'Azeite de oliva',
    description: 'Óleo de oliva, sem preparo adicional.',
    category: 'Óleos e temperos',
    preparationState: 'other',
    nutritionPer100g: {
      energyKcal: 884, carbohydratesG: 0, proteinG: 0, totalFatG: 100,
      saturatedFatG: 14, fiberG: 0, sugarsG: 0, sodiumMg: 2,
    },
  }),
];

export const demoStarterRecipe = [
  { foodId: 'demo-frango-grelhado', amountGrams: '120' },
  { foodId: 'demo-arroz-branco-cozido', amountGrams: '120' },
  { foodId: 'demo-pure-batata', amountGrams: '100' },
  { foodId: 'demo-cebolinha-temperos', amountGrams: '10' },
];

export function createDemoStarterIngredients() {
  return demoStarterRecipe.flatMap(({ foodId, amountGrams }) => {
    const food = demoIngredientFoods.find(({ id }) => id === foodId);
    return food ? [{ ...food, id: `starter-${food.id}`, amountGrams }] : [];
  });
}
