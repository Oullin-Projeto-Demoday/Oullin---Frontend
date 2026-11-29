import React, { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './DashboardPages.jsx';
import {
  getInitialIngredients,
  readIngredientDraft,
  readTechnicalSheetDraft,
  writeIngredientDraft,
  writeTechnicalSheetDraft,
} from './dishFlowStorage.js';
import {
  calculateIngredientNutrients,
  normalizeIngredient,
  nutrientFields,
  preparationStates,
} from './nutritionCalculations.js';
import {
  readIngredientCatalog,
  removeIngredientFromCatalog,
  upsertIngredientCatalog,
  writeIngredientCatalog,
} from './ingredientCatalogStorage.js';
import {
  searchLocalIngredientCatalog,
  searchNutritionSources,
} from './nutritionSearchService.js';
import { searchTbcaFoods } from './tbcaFoods.js';
import { demoIngredientCategories, demoIngredientFoods } from './nutritionDemoFoods.js';

const noSourceProviders = [];
const starterIngredientSuggestions = [
  'demo-arroz-branco-cozido',
  'demo-arroz-integral-cozido',
  'demo-frango-grelhado',
  'demo-feijao-carioca-cozido',
]
  .map((id) => demoIngredientFoods.find((food) => food.id === id))
  .filter(Boolean);

function Stepper({ dishName }) {
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;
  return (
    <ol className="tbca-stepper" aria-label="Etapas do cadastro do prato">
      <li className="is-complete">
        <a href={`./utensilios.html${dishQuery}`}><span aria-hidden="true">✓</span>Utensílios</a>
      </li>
      <li className="is-complete">
        <a href={`./ingredientes-alergenicos.html${dishQuery}`}>
          <span aria-hidden="true">✓</span>Ingredientes e alergênicos
        </a>
      </li>
      <li className="is-complete">
        <a href={`./ficha-tecnica.html${dishQuery}`}><span aria-hidden="true">✓</span>Ficha técnica</a>
      </li>
      <li className="is-current" aria-current="step">
        <span>4</span><strong>Ingredientes</strong>
      </li>
    </ol>
  );
}

function emptyIngredientForm() {
  return {
    name: '',
    description: '',
    category: '',
    preparationState: '',
    sourceName: '',
    sourceReference: '',
    nutritionPer100g: Object.fromEntries(nutrientFields.map(({ key }) => [key, ''])),
  };
}

function ingredientToForm(ingredient) {
  const normalized = normalizeIngredient(ingredient);
  return {
    name: normalized.name,
    description: normalized.description,
    category: normalized.category,
    preparationState: normalized.preparationState,
    sourceName: normalized.source.name === 'Fonte não informada' ? '' : normalized.source.name,
    sourceReference: normalized.source.reference,
    nutritionPer100g: Object.fromEntries(nutrientFields.map(({ key }) => [
      key,
      normalized.nutritionPer100g[key] === null ? '' : String(normalized.nutritionPer100g[key]),
    ])),
  };
}

function readPageData(dishName) {
  const params = new URLSearchParams(window.location.search);
  const ingredientDraft = readIngredientDraft(dishName);
  const technicalDraft = readTechnicalSheetDraft(dishName);
  const ingredients = (
    ingredientDraft?.ingredients
    || technicalDraft?.ingredients
    || getInitialIngredients(dishName)
  ).map(normalizeIngredient);
  const editingId = params.get('item') || params.get('ingrediente');
  const selectedIngredient = editingId
    ? ingredients.find((ingredient) => ingredient.id === editingId)
    : ingredients.find((ingredient) => (
      ingredient.name.toLocaleLowerCase() === (params.get('nome') || '').toLocaleLowerCase()
    ));
  const starterRice = dishName === 'Marmita de frango'
    ? ingredients.find((ingredient) => ingredient.id === 'starter-demo-arroz-branco-cozido')
    : null;

  return {
    ingredientDraft,
    technicalDraft,
    ingredients,
    selectedIngredient: selectedIngredient || starterRice || null,
    origin: params.get('origem') === 'ingredientes' ? 'ingredients' : 'technical',
  };
}

function readCatalogState() {
  try {
    return { items: readIngredientCatalog(), error: '' };
  } catch (error) {
    console.error('Falha ao carregar a biblioteca local de ingredientes.', error);
    return {
      items: [],
      error: error instanceof Error ? error.message : 'A biblioteca local não pôde ser carregada.',
    };
  }
}

function getPreparationLabel(value) {
  return preparationStates.find((state) => state.value === value)?.label || 'Preparo não informado';
}

function formatNutrient(value, unit) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${unit}`;
}

function formatNutrientValue(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function PreviewDialog({ ingredient, onClose }) {
  const normalized = normalizeIngredient(ingredient || {});
  return (
    <div className="tbca-preview-backdrop" role="presentation" onClick={onClose}>
      <section
        className="tbca-preview-dialog mobile-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tbca-preview-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mobile-preview-screen tbca-app-preview">
          <header id="tbca-preview-title">
            <span>Prévia dos dados nutricionais</span>
            <h2>{normalized.name || 'Ingrediente'}</h2>
          </header>
          <p>Preparo: {getPreparationLabel(normalized.preparationState)}</p>
          <table>
            <thead>
              <tr><th scope="col">Nutriente</th><th scope="col">Unidade</th><th scope="col">Por 100 g</th></tr>
            </thead>
            <tbody>
              {nutrientFields.map(({ key, label, unit }) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  <td>{unit}</td>
                  <td>{formatNutrient(normalized.nutritionPer100g[key], unit)}</td>
                </tr>
              ))}
              {normalized.additionalNutrients.map((nutrient) => (
                <tr key={nutrient.id || nutrient.name}>
                  <th scope="row">{nutrient.name}</th>
                  <td>{nutrient.unit}</td>
                  <td>{formatNutrient(nutrient.valuePer100g, nutrient.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="tbca-preview-source">
            Fonte: {normalized.source.name} · Referência: {normalized.source.reference || 'não informada'}
          </p>
          <p className="tbca-app-preview-empty">
            {normalized.source.type === 'demo-simulated'
              ? 'Dados simulados para demonstração acadêmica; não são valores oficiais.'
              : 'Valores ausentes permanecem indisponíveis e não são estimados.'}
          </p>
          <footer className="mobile-preview-actions">
            <button type="button" onClick={onClose}>Fechar prévia</button>
          </footer>
        </div>
      </section>
    </div>
  );
}

function recordKey(food) {
  return food.source?.recordId
    ? `${food.source.type}:${food.source.recordId}`
    : `${food.source?.type || 'source'}:${food.name}:${food.preparationState}`;
}

function sameIngredientIdentity(left, right) {
  if (
    left.id === right.id
    || (
      right.source.recordId
      && left.source.type === right.source.type
      && left.source.recordId === right.source.recordId
    )
  ) return true;
  return left.source.type === right.source.type
    && left.preparationState === right.preparationState
    && left.name.trim().toLocaleLowerCase() === right.name.trim().toLocaleLowerCase()
    && left.source.reference.trim().toLocaleLowerCase() === right.source.reference.trim().toLocaleLowerCase();
}

function FoodSummary({ ingredient }) {
  if (!ingredient) return null;
  const normalized = normalizeIngredient(ingredient);

  return (
    <section className="tbca-selected-food" aria-labelledby="tbca-selected-food-title">
      <header className="tbca-selected-food-header">
        <span className="tbca-source-badge">
          {normalized.source.type === 'demo-simulated' ? 'DEMO' : normalized.source.name}
        </span>
        <h2 id="tbca-selected-food-title">{normalized.name}</h2>
      </header>
      <p className="tbca-selected-food-meta">
        {getPreparationLabel(normalized.preparationState)} · {normalized.category || 'Sem categoria'}
      </p>
      <p className="tbca-selected-food-description">
        {normalized.description || 'Descrição não disponibilizada pela fonte.'}
      </p>
      <div className="tbca-food-nutrition-scroll">
        <table className="tbca-food-nutrition-table">
          <thead>
            <tr>
              <th scope="col">Componente</th>
              <th scope="col">Unidade</th>
              <th scope="col">Valor por 100 g</th>
            </tr>
          </thead>
          <tbody>
            {nutrientFields.map(({ key, label, unit }) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{unit}</td>
                <td>{formatNutrientValue(normalized.nutritionPer100g[key])}</td>
              </tr>
            ))}
            {normalized.additionalNutrients.map((nutrient) => (
              <tr key={nutrient.id || `${nutrient.name}-${nutrient.unit}`}>
                <th scope="row">{nutrient.name}</th>
                <td>{nutrient.unit}</td>
                <td>{formatNutrientValue(nutrient.valuePer100g)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="tbca-food-details">
        <summary>Ver origem e referência</summary>
        <p>{normalized.source.name} · {normalized.source.reference || 'Referência não informada'}</p>
        <p>Código: {normalized.source.recordId || 'não informado'}</p>
      </details>
    </section>
  );
}

function FoodResult({ food, isSelected, onSelect }) {
  const source = food.source || {};
  const preparationMismatch = food.match && !food.match.stateMatches;

  return (
    <li className="tbca-food-result">
      <button
        type="button"
        className={isSelected ? 'is-selected' : ''}
        onClick={onSelect}
        disabled={preparationMismatch}
        aria-pressed={isSelected}
        aria-label={`Escolher ${food.name}`}
      >
        <strong>{food.name}</strong>
        <span>
          {getPreparationLabel(food.preparationState)} · {food.category || 'Categoria não informada'}
        </span>
        <small>{source.type === 'demo-simulated'
          ? 'Valores simulados por 100 g'
          : source.name || 'Origem não informada'}</small>
        {preparationMismatch && (
          <small className="is-mismatch">
            Este alimento tem outro preparo. Ajuste o filtro para selecioná-lo.
          </small>
        )}
      </button>
    </li>
  );
}

export default function TBCAPage({
  searchAdapter = null,
  sourceProviders = noSourceProviders,
} = {}) {
  const dishName = new URLSearchParams(window.location.search).get('prato') || 'Marmita de frango';
  const [pageData] = useState(() => readPageData(dishName));
  const [ingredients, setIngredients] = useState(pageData.ingredients);
  const [catalogState, setCatalogState] = useState(readCatalogState);
  const [selectedRecord, setSelectedRecord] = useState(pageData.selectedIngredient);
  const [recipeAmount, setRecipeAmount] = useState(pageData.selectedIngredient?.amountGrams || '');
  const [query, setQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchPreparation, setSearchPreparation] = useState('');
  const [searchMessage, setSearchMessage] = useState('Sugestões para começar');
  const [searchResults, setSearchResults] = useState(starterIngredientSuggestions);
  const [searching, setSearching] = useState(false);
  const [manualForm, setManualForm] = useState(emptyIngredientForm);
  const [editingCatalogId, setEditingCatalogId] = useState(null);
  const [manualFormOpen, setManualFormOpen] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const catalog = catalogState.items;
  const catalogError = catalogState.error;
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;
  const cancelUrl = pageData.origin === 'ingredients'
    ? `./ingredientes-alergenicos.html${dishQuery}`
    : `./ficha-tecnica.html${dishQuery}`;

  const providers = useMemo(() => {
    const configuredProviders = [];
    if (typeof searchAdapter === 'function') {
      configuredProviders.push({
        id: 'tbca',
        name: 'TBCA',
        priority: 0,
        search: (params) => searchTbcaFoods({ ...params, adapter: searchAdapter }),
      });
    }
    return [...configuredProviders, ...sourceProviders];
  }, [searchAdapter, sourceProviders]);

  useEffect(() => {
    if (catalogError) return;
    try {
      writeIngredientCatalog(catalog);
    } catch (storageError) {
      console.error('Falha ao salvar a biblioteca local de ingredientes.', storageError);
      setCatalogState((current) => ({
        ...current,
        error: storageError instanceof Error
          ? storageError.message
          : 'A biblioteca não pôde ser salva neste navegador.',
      }));
    }
  }, [catalog, catalogError]);

  useEffect(() => {
    try {
      const currentIngredientDraft = pageData.ingredientDraft || {
        dishName,
        allergenStates: {},
        customerIngredients: '',
      };
      writeIngredientDraft({ ...currentIngredientDraft, dishName, ingredients });
      writeTechnicalSheetDraft({
        ...(pageData.technicalDraft || {}),
        dishName,
        ingredients,
      });
    } catch (storageError) {
      setError('Não foi possível salvar as alterações deste prato neste navegador.');
      console.error('Falha ao salvar ingredientes do prato.', storageError);
    }
  }, [dishName, ingredients, pageData.ingredientDraft, pageData.technicalDraft]);

  async function submitSearch(event) {
    event.preventDefault();
    setSearching(true);
    setSearchMessage('');
    setSearchResults([]);
    setError('');

    try {
      const localResults = searchLocalIngredientCatalog(
        [...demoIngredientFoods, ...catalog],
        query,
        searchPreparation,
        searchCategory,
      );
      const sourceResponse = await searchNutritionSources({
        query,
        preparationState: searchPreparation,
        providers,
      });
      const seen = new Set();
      const results = [...sourceResponse.results, ...localResults].filter((food) => {
        const key = recordKey(food);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setSearchResults(results);
      if (sourceResponse.status === 'not-configured' || sourceResponse.status === 'idle') {
        setSearchMessage(results.length
          ? `${results.length} ingrediente(s) encontrado(s).`
          : 'Não encontramos esse ingrediente. Tente outro nome ou ajuste os filtros.');
      } else if (sourceResponse.status === 'not-found') {
        setSearchMessage(results.length
          ? `${results.length} ingrediente(s) encontrado(s).`
          : sourceResponse.message);
      } else {
        setSearchMessage(`${results.length} ingrediente(s) encontrado(s).`);
      }
    } catch (searchError) {
      setSearchMessage(searchError instanceof Error
        ? `A pesquisa não foi concluída: ${searchError.message}`
        : 'A pesquisa não foi concluída por um erro inesperado.');
      console.error('Falha ao pesquisar ingredientes.', searchError);
    } finally {
      setSearching(false);
    }
  }

  function selectFood(food) {
    if (catalogError) {
      setError(`A biblioteca local não está disponível: ${catalogError}`);
      return;
    }
    const result = upsertIngredientCatalog(catalog, food);
    setCatalogState({ items: result.items, error: '' });
    setSelectedRecord(result.ingredient);
    setRecipeAmount('');
    setError('');
    setMessage(result.created
      ? 'Ingrediente escolhido. Agora informe quanto vai usar.'
      : 'Ingrediente selecionado. Informe quanto vai usar.');
  }

  function addSelectedToRecipe(event) {
    event.preventDefault();
    if (!selectedRecord) {
      setError('Selecione um alimento antes de adicioná-lo ao prato.');
      return;
    }
    if (catalogError) {
      setError(`Não foi possível usar a biblioteca local: ${catalogError}`);
      return;
    }
    const amount = Number(recipeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Informe uma quantidade em gramas maior que zero.');
      return;
    }

    const saved = upsertIngredientCatalog(catalog, selectedRecord);
    const recipeItem = normalizeIngredient({
      ...saved.ingredient,
      amountGrams: String(amount),
    });
    const existing = ingredients.find((item) => sameIngredientIdentity(item, recipeItem));
    const nextIngredients = existing
      ? ingredients.map((item) => (
        item.id === existing.id ? { ...recipeItem, id: existing.id } : item
      ))
      : [...ingredients, recipeItem];

    setCatalogState({ items: saved.items, error: '' });
    setIngredients(nextIngredients);
    setSelectedRecord(saved.ingredient);
    setError('');
    setMessage(existing
      ? 'Quantidade atualizada no prato.'
      : 'Ingrediente adicionado ao prato.');
  }

  function updateManualForm(field, value) {
    setManualForm((current) => ({ ...current, [field]: value }));
    setError('');
    setMessage('');
  }

  function updateManualNutrient(key, value) {
    setManualForm((current) => ({
      ...current,
      nutritionPer100g: { ...current.nutritionPer100g, [key]: value },
    }));
    setError('');
    setMessage('');
  }

  function saveManualIngredient(event) {
    event.preventDefault();
    if (catalogError) {
      setError(`A biblioteca local não está disponível: ${catalogError}`);
      return;
    }
    if (!manualForm.name.trim() || !manualForm.preparationState) {
      setError('Informe o nome e o estado de preparo do ingrediente.');
      return;
    }
    const nutritionPer100g = {};
    for (const { key, label } of nutrientFields) {
      const rawValue = manualForm.nutritionPer100g[key].trim();
      if (!rawValue) {
        nutritionPer100g[key] = null;
        continue;
      }
      const value = Number(rawValue);
      if (!Number.isFinite(value) || value < 0) {
        setError(`Informe um valor válido e não negativo para ${label}, ou deixe o campo vazio.`);
        return;
      }
      nutritionPer100g[key] = value;
    }

    const candidate = {
      id: editingCatalogId || undefined,
      name: manualForm.name.trim(),
      description: manualForm.description.trim(),
      category: manualForm.category,
      preparationState: manualForm.preparationState,
      referenceAmount: 100,
      referenceUnit: 'g',
      nutritionPer100g,
      source: {
        type: 'user-entered',
        name: manualForm.sourceName.trim() || 'Informado manualmente',
        reference: manualForm.sourceReference.trim() || 'Sem referência informada',
        verified: false,
      },
    };
    const baseItems = editingCatalogId
      ? catalog.filter((item) => item.id !== editingCatalogId)
      : catalog;
    const saved = upsertIngredientCatalog(baseItems, candidate);
    setCatalogState({ items: saved.items, error: '' });
    setSelectedRecord(saved.ingredient);
    setRecipeAmount('');
    setManualForm(emptyIngredientForm());
    setEditingCatalogId(null);
    setManualFormOpen(false);
    setError('');
    setMessage('Ingrediente personalizado salvo. Os valores ficam identificados como não verificados.');
  }

  function editCatalogIngredient(ingredient) {
    setEditingCatalogId(ingredient.id);
    setManualForm(ingredientToForm(ingredient));
    setManualFormOpen(true);
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function removeCatalogIngredient(id) {
    setCatalogState({
      items: removeIngredientFromCatalog(catalog, id),
      error: catalogError,
    });
    if (selectedRecord?.id === id) setSelectedRecord(null);
    setMessage('Ingrediente removido da biblioteca. Cópias já usadas em pratos não são apagadas.');
    setError('');
  }

  function removeDishIngredient(id) {
    setIngredients((current) => current.filter((ingredient) => ingredient.id !== id));
    setMessage('Ingrediente removido deste prato. A biblioteca reutilizável não foi alterada.');
    setError('');
  }

  const previewIngredient = selectedRecord || pageData.selectedIngredient || {
    name: '',
    preparationState: '',
    nutritionPer100g: {},
    source: {},
  };
  const selectedAmountNutrition = selectedRecord
    ? calculateIngredientNutrients({ ...selectedRecord, amountGrams: recipeAmount })
    : null;
  const selectedIngredientInRecipe = selectedRecord
    ? ingredients.some((ingredient) => sameIngredientIdentity(ingredient, selectedRecord))
    : false;

  return (
    <div className="merchant-site tbca-site">
      <Sidebar page="menu" />
      <main className="main tbca-page">
        <header className="tbca-page-header">
          <div>
            <p className="tbca-breadcrumb">
              <a href="./cardapio.html">Cardápio</a><span>›</span>{dishName}
            </p>
            <h1>Tabela de ingredientes</h1>
            <p>Escolha ingredientes da base demonstrativa ou pesquise pelo nome.</p>
          </div>
          <button type="button" onClick={() => setPreviewOpen(true)}>Pré-visualizar no app</button>
        </header>

        <Stepper dishName={dishName} />

        {catalogError && (
          <p className="tbca-error" role="alert">
            Não foi possível acessar ou salvar seus ingredientes neste navegador: {catalogError}
            {' '}Seus dados não foram alterados.
          </p>
        )}
        {error && <p className="tbca-error" role="alert">{error}</p>}
        {message && <p className="tbca-success" role="status">{message}</p>}

        <div className="tbca-workspace">
          <section className="tbca-search-panel" aria-labelledby="tbca-search-title">
            <h2 id="tbca-search-title">Encontre um ingrediente</h2>
            <p>Digite o nome do alimento ou escolha um resultado da lista.</p>
            <p className="tbca-demo-catalog-note">Dados simulados para demonstração acadêmica</p>
            <form onSubmit={submitSearch}>
              <label>
                <span>Nome do ingrediente</span>
                <input
                  value={query}
                  onChange={(event) => {
                    const nextQuery = event.target.value;
                    setQuery(nextQuery);
                    setSearchResults(nextQuery.trim() ? [] : starterIngredientSuggestions);
                    setSearchMessage(nextQuery.trim() ? '' : 'Sugestões para começar');
                  }}
                  placeholder="Ex.: arroz, frango, feijão"
                />
              </label>
              <button type="submit" disabled={searching || (!query.trim() && !searchCategory)}>
                {searching ? 'Buscando…' : 'Buscar'}
              </button>
            </form>
            <details className="tbca-search-filters">
              <summary>Filtros opcionais</summary>
              <div>
                <label>
                  <span>Categoria</span>
                  <select value={searchCategory} onChange={(event) => setSearchCategory(event.target.value)}>
                    <option value="">Todas as categorias</option>
                    {demoIngredientCategories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Preparo</span>
                  <select value={searchPreparation} onChange={(event) => setSearchPreparation(event.target.value)}>
                    <option value="">Qualquer preparo</option>
                    {preparationStates.map(({ value, label }) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </details>
            {searchMessage && <p role="status">{searchMessage}</p>}
            {searchResults.length > 0 && (
              <>
                <p className="tbca-result-count">
                  {searchResults.length} {searchResults.length === 1 ? 'resultado' : 'resultados'}
                </p>
                <ul className="tbca-search-results" aria-label="Resultados do catálogo de ingredientes">
                  {searchResults.map((food) => (
                    <FoodResult
                      key={recordKey(food)}
                      food={food}
                      isSelected={Boolean(selectedRecord && recordKey(selectedRecord) === recordKey(food))}
                      onSelect={() => selectFood(food)}
                    />
                  ))}
                </ul>
              </>
            )}
            <p className="tbca-manual-shortcut">
              Não encontrou?{' '}
              <a href="#tbca-manual-entry" onClick={() => setManualFormOpen(true)}>
                Cadastre o ingrediente
              </a>
            </p>
          </section>

          {selectedRecord ? (
            <div className="tbca-selection-workflow">
              <FoodSummary ingredient={selectedRecord} />
              <form className="tbca-recipe-amount" onSubmit={addSelectedToRecipe}>
                <h2>{selectedIngredientInRecipe ? 'Ingrediente da ficha' : 'Adicionar à ficha'}</h2>
                <label>
                  <span>Quantidade no prato</span>
                  <div className="tbca-amount-input">
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      required
                      value={recipeAmount}
                      placeholder="Ex.: 120"
                      onChange={(event) => setRecipeAmount(event.target.value)}
                    />
                    <span>g</span>
                  </div>
                </label>
                <div className="tbca-portion-preview" aria-live="polite">
                  <span>Na sua quantidade</span>
                  {Number(recipeAmount) > 0 ? (
                    <>
                      <strong>{formatNutrient(selectedAmountNutrition?.energyKcal.value, 'kcal')}</strong>
                      <small>
                        {formatNutrient(selectedAmountNutrition?.carbohydratesG.value, 'g')} carb. ·{' '}
                        {formatNutrient(selectedAmountNutrition?.proteinG.value, 'g')} prot. ·{' '}
                        {formatNutrient(selectedAmountNutrition?.totalFatG.value, 'g')} gord.
                      </small>
                    </>
                  ) : (
                    <small>Informe a quantidade para ver o cálculo.</small>
                  )}
                </div>
                <button type="submit" disabled={Boolean(catalogError)}>
                  {selectedIngredientInRecipe ? 'Atualizar quantidade' : 'Adicionar ingrediente'}
                </button>
                <button
                  type="button"
                  className="tbca-cancel-selection"
                  onClick={() => {
                    setSelectedRecord(null);
                    setRecipeAmount('');
                    setMessage('');
                    setError('');
                  }}
                >
                  Cancelar
                </button>
              </form>
            </div>
          ) : (
            <div className="tbca-selection-placeholder">
              <p>Escolha um ingrediente para ver os valores e adicioná-lo ao prato.</p>
            </div>
          )}
        </div>

        <section className="tbca-dish-ingredients" aria-labelledby="tbca-dish-ingredients-title">
          <header>
            <div>
              <h2 id="tbca-dish-ingredients-title">Ingredientes do prato</h2>
              <p>Confira o que já adicionou. Você pode remover itens ou mudar a quantidade na ficha técnica.</p>
            </div>
            <span>{ingredients.length} {ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}</span>
          </header>
          {ingredients.length > 0 ? (
            <ul>
              {ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <div className="tbca-dish-ingredient-name">
                    <strong>{ingredient.name || 'Ingrediente sem nome'}</strong>
                    <span>
                      {ingredient.category ? `${ingredient.category} · ` : ''}
                      {getPreparationLabel(ingredient.preparationState)} · {ingredient.amountGrams || '—'} g
                    </span>
                    <small>
                      Fonte: {ingredient.source.name} · Código: {ingredient.source.recordId || 'não informado'}
                      {ingredient.source.verified ? ' · verificada' : ' · não verificada'}
                    </small>
                  </div>
                  <div className="tbca-ingredient-actions">
                    <button type="button" onClick={() => setSelectedRecord(ingredient)}>Ver resumo</button>
                    <button
                      type="button"
                      className="tbca-remove-ingredient"
                      onClick={() => removeDishIngredient(ingredient.id)}
                    >
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tbca-no-dish-ingredients">Seus ingredientes aparecerão aqui depois que você adicioná-los.</p>
          )}
          {ingredients.length > 0 && (
            <a className="tbca-next-step" href={`./ficha-tecnica.html${dishQuery}`}>
              Próximo: ver ficha nutricional
            </a>
          )}
        </section>

        <details className="tbca-saved-library">
          <summary>Ingredientes salvos para reutilizar ({catalog.length})</summary>
          <section className="tbca-dish-ingredients tbca-catalog-panel" aria-labelledby="tbca-catalog-title">
            <header>
              <div>
                <h2 id="tbca-catalog-title">Seus ingredientes salvos</h2>
                <p>Você pode usar estes ingredientes novamente em outros pratos. Eles ficam salvos neste navegador.</p>
              </div>
            </header>
            {catalog.length ? (
              <ul>
                {catalog.map((ingredient) => (
                  <li key={ingredient.id}>
                    <div className="tbca-dish-ingredient-name">
                      <strong>{ingredient.name}</strong>
                      <span>
                        {ingredient.category ? `${ingredient.category} · ` : ''}
                        {getPreparationLabel(ingredient.preparationState)} · {ingredient.source.name}
                      </span>
                      <small>
                        Código: {ingredient.source.recordId || 'não informado'} ·
                        {' '}{ingredient.source.verified ? 'fonte verificada' : 'fonte não verificada'}
                      </small>
                      <small>Nutrientes por 100 g</small>
                      <div className="tbca-result-nutrients">
                        {nutrientFields.map(({ key, label, unit }) => (
                          <span key={key}>{label}: {formatNutrient(ingredient.nutritionPer100g[key], unit)}</span>
                        ))}
                        {ingredient.additionalNutrients.map((nutrient) => (
                          <span key={nutrient.id || nutrient.name}>
                            {nutrient.name}: {formatNutrient(nutrient.valuePer100g, nutrient.unit)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="tbca-ingredient-actions">
                      <button
                        type="button"
                        onClick={() => selectFood(ingredient)}
                        disabled={Boolean(catalogError)}
                      >
                        Usar neste prato
                      </button>
                      {ingredient.source.type === 'user-entered' && (
                        <button
                          type="button"
                          onClick={() => editCatalogIngredient(ingredient)}
                          disabled={Boolean(catalogError)}
                        >
                          Editar dados
                        </button>
                      )}
                      <button
                        type="button"
                        className="tbca-remove-ingredient"
                        onClick={() => removeCatalogIngredient(ingredient.id)}
                        disabled={Boolean(catalogError)}
                      >
                        Remover
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tbca-no-dish-ingredients">Ainda não há ingredientes salvos.</p>
            )}
          </section>
        </details>

        <details
          id="tbca-manual-entry"
          className="tbca-manual-entry"
          open={manualFormOpen}
          onToggle={(event) => setManualFormOpen(event.currentTarget.open)}
        >
          <summary>{editingCatalogId ? 'Editar ingrediente personalizado' : 'Adicionar ingrediente personalizado'}</summary>
          <form className="tbca-ingredient-form" onSubmit={saveManualIngredient}>
            <header>
              <div>
                <h2>{editingCatalogId ? 'Editar ingrediente' : 'Cadastrar ingrediente'}</h2>
                <p>Use esta opção se não encontrou o ingrediente na busca.</p>
              </div>
            </header>
            <div className="tbca-ingredient-fields">
              <label>
                <span>Nome do alimento</span>
                <input required value={manualForm.name} onChange={(event) => updateManualForm('name', event.target.value)} />
              </label>
              <label>
                <span>Descrição / variedade</span>
                <input value={manualForm.description} onChange={(event) => updateManualForm('description', event.target.value)} />
              </label>
              <label>
                <span>Categoria</span>
                <select
                  required
                  value={manualForm.category}
                  onChange={(event) => updateManualForm('category', event.target.value)}
                >
                  <option value="">Selecione</option>
                  {demoIngredientCategories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Estado de preparo</span>
                <select
                  required
                  value={manualForm.preparationState}
                  onChange={(event) => updateManualForm('preparationState', event.target.value)}
                >
                  <option value="">Selecione</option>
                  {preparationStates.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
            <fieldset className="tbca-nutrient-inputs">
              <legend>Valores nutricionais por 100 g</legend>
              <p>Preencha o que souber. Campos vazios ficam como não informados.</p>
              <div>
                {nutrientFields.map(({ key, label, unit }) => (
                  <label key={key}>
                    <span>{label} ({unit})</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={manualForm.nutritionPer100g[key]}
                      onChange={(event) => updateManualNutrient(key, event.target.value)}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="tbca-source-fields">
              <label>
                <span>De onde vieram os valores (opcional)</span>
                <input
                  value={manualForm.sourceName}
                  onChange={(event) => updateManualForm('sourceName', event.target.value)}
                  placeholder="Ex.: rótulo da embalagem"
                />
              </label>
              <label>
                <span>Referência (opcional)</span>
                <input
                  value={manualForm.sourceReference}
                  onChange={(event) => updateManualForm('sourceReference', event.target.value)}
                  placeholder="Ex.: produto ou versão"
                />
              </label>
            </div>
            <p className="tbca-manual-data-note">
              Registro armazenado como não verificado; os valores informados não são apresentados como dados oficiais.
            </p>
            <div className="tbca-form-actions">
              {editingCatalogId && (
                <button
                  type="button"
                  className="tbca-cancel-button"
                  onClick={() => {
                    setEditingCatalogId(null);
                    setManualForm(emptyIngredientForm());
                    setManualFormOpen(false);
                  }}
                >
                  Cancelar edição
                </button>
              )}
              <button type="submit" className="tbca-add-button" disabled={Boolean(catalogError)}>
                {editingCatalogId ? 'Salvar alterações' : 'Salvar ingrediente'}
              </button>
            </div>
          </form>
        </details>

        <footer className="tbca-page-footer">
          <span>Dados simulados para demonstração acadêmica; não são oficiais. As alterações ficam salvas neste navegador.</span>
          <div>
            <a href={cancelUrl}>Voltar</a>
            <a className="tbca-finish-button" href={`./ficha-tecnica.html${dishQuery}`}>Concluir</a>
          </div>
        </footer>
      </main>

      {previewOpen && (
        <PreviewDialog ingredient={previewIngredient} onClose={() => setPreviewOpen(false)} />
      )}
    </div>
  );
}
