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
  buildTechnicalSheetPayload,
  calculateIngredientNutrients,
  calculateRecipeNutrition,
  normalizeIngredient,
  nutrientFields,
  preparationStates,
} from './nutritionCalculations.js';

function Stepper({ dishName }) {
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;
  const tbcaUrl = `./tabela-tbca.html${dishQuery}&origem=ficha`;
  return (
    <ol className="technical-stepper" aria-label="Etapas do cadastro do prato">
      <li className="is-complete">
        <a href={`./utensilios.html${dishQuery}`}><span aria-hidden="true">✓</span>Utensílios</a>
      </li>
      <li className="is-complete">
        <a href={`./ingredientes-alergenicos.html${dishQuery}`}>
          <span aria-hidden="true">✓</span>Ingredientes e alergênicos
        </a>
      </li>
      <li className="is-current" aria-current="step">
        <span>3</span><strong>Ficha técnica</strong>
      </li>
      <li><a href={tbcaUrl}><span>4</span>Dados nutricionais</a></li>
    </ol>
  );
}

function formatNumber(value) {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function formatResult(result, unit) {
  if (result.value === null || !Number.isFinite(result.value)) return '—';
  if (!result.complete && result.value === 0) return '—*';
  return `${formatNumber(result.value)} ${unit}${result.complete ? '' : '*'}`;
}

function NutritionSummary({ nutrition, hasPortionCount }) {
  const values = hasPortionCount ? nutrition.perPortion : nutrition.total;
  const defaultEnergyNote = nutrition.ingredientWeightComplete
    ? `Ingredientes: ${formatNumber(nutrition.totalIngredientWeightGrams)} g`
    : 'No prato todo';
  const summaryTitle = hasPortionCount
    ? 'Resumo nutricional por porção'
    : 'Resumo nutricional da receita';

  return (
    <section className="technical-summary-table" aria-labelledby="nutrition-summary-title">
      <h2 id="nutrition-summary-title">{summaryTitle}</h2>
      <div className="technical-summary-cards">
        {nutrientFields.slice(0, 4).map(({ key, label, unit }) => (
          <article className={key === 'energyKcal' ? 'is-energy' : ''} key={key}>
            <span>{key === 'energyKcal' ? 'Valor energético' : label}</span>
            <strong>{formatResult(values[key], unit)}</strong>
            <small>
              {hasPortionCount
                ? 'Em cada porção'
                : key === 'energyKcal' ? defaultEnergyNote : 'No prato todo'}
            </small>
          </article>
        ))}
      </div>
      <details className="technical-full-nutrition">
        <summary>Ver todos os nutrientes e valores por 100 g</summary>
        <p>* indica um resultado parcial. — indica que não há informação suficiente.</p>
        <div className="technical-table-scroll">
          <table className="technical-table technical-nutrition-totals">
            <thead>
              <tr>
                <th scope="col">Nutriente</th>
                <th scope="col">No prato todo</th>
                <th scope="col">A cada 100 g</th>
                <th scope="col">Em cada porção</th>
              </tr>
            </thead>
            <tbody>
              {nutrientFields.map(({ key, label, unit }) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  <td>{formatResult(nutrition.total[key], unit)}</td>
                  <td>{formatResult(nutrition.per100g[key], unit)}</td>
                  <td>{formatResult(nutrition.perPortion[key], unit)}</td>
                </tr>
              ))}
              {nutrition.additionalNutrients.map((nutrient) => (
                <tr key={nutrient.id || `${nutrient.name}-${nutrient.unit}`}>
                  <th scope="row">{nutrient.name}</th>
                  <td>{formatResult(nutrient.total, nutrient.unit)}</td>
                  <td>{formatResult(nutrient.per100g, nutrient.unit)}</td>
                  <td>{formatResult(nutrient.perPortion, nutrient.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function PreviewDialog({ dishName, nutrition, ingredients, hasPortionCount, onClose }) {
  const values = hasPortionCount ? nutrition.perPortion : nutrition.total;

  return (
    <div className="technical-preview-backdrop" role="presentation" onClick={onClose}>
      <section
        className="technical-preview-dialog mobile-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="technical-preview-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mobile-preview-screen technical-app-preview">
          <header>
            <h2 id="technical-preview-title">Ficha técnica</h2>
            <p>{dishName} · {ingredients.length} {ingredients.length === 1 ? 'ingrediente' : 'ingredientes'}</p>
          </header>
          <section className="technical-app-ingredient-list" aria-label="Ingredientes e quantidades">
            <h3>Ingredientes da receita</h3>
            <ul>
              {ingredients.map((ingredient) => {
                const amount = Number(ingredient.amountGrams);
                const amountLabel = Number.isFinite(amount) && amount > 0
                  ? `${formatNumber(amount)} g`
                  : 'Quantidade não informada';
                return (
                  <li key={ingredient.id}>
                    <span>{ingredient.name || 'Ingrediente sem nome'}</span>
                    <strong>{amountLabel}</strong>
                  </li>
                );
              })}
              {ingredients.length === 0 && <li>Nenhum ingrediente cadastrado.</li>}
            </ul>
            <p>Esta prévia acompanha as quantidades e os cálculos da ficha.</p>
          </section>
          <section className="technical-app-nutrients">
            <table>
              <thead>
                <tr>
                  <th>Nutriente</th>
                  <th>{hasPortionCount ? 'Por porção' : 'No prato'}</th>
                </tr>
              </thead>
              <tbody>
                {nutrientFields.map(({ key, label, unit }) => (
                  <tr key={key}>
                    <td>{label}</td>
                    <td>{formatResult(values[key], unit)}</td>
                  </tr>
                ))}
                {nutrition.additionalNutrients.map((nutrient) => (
                  <tr key={nutrient.id || `${nutrient.name}-${nutrient.unit}`}>
                    <td>{nutrient.name}</td>
                    <td>{formatResult(
                      hasPortionCount ? nutrient.perPortion : nutrient.total,
                      nutrient.unit,
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>* Valores parciais. “—” indica que a informação não foi preenchida.</p>
          </section>
          <footer className="mobile-preview-actions">
            <button type="button" onClick={onClose}>Entendi</button>
          </footer>
        </div>
      </section>
    </div>
  );
}

export default function TechnicalSheetPage() {
  const dishName = new URLSearchParams(window.location.search).get('prato') || 'Marmita de frango';
  const [savedIngredientDraft] = useState(() => readIngredientDraft(dishName));
  const [savedTechnicalDraft] = useState(() => readTechnicalSheetDraft(dishName));
  const [ingredients, setIngredients] = useState(() => (
    (savedIngredientDraft?.ingredients
      || savedTechnicalDraft?.ingredients
      || getInitialIngredients(dishName)).map(normalizeIngredient)
  ));
  const [finalWeightGrams, setFinalWeightGrams] = useState(
    () => savedTechnicalDraft?.finalWeightGrams ?? '',
  );
  const [portionCount, setPortionCount] = useState(
    () => savedTechnicalDraft?.portionCount ?? '',
  );
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const nutrition = useMemo(() => calculateRecipeNutrition(ingredients, {
    finalWeightGrams,
    portionCount,
  }), [ingredients, finalWeightGrams, portionCount]);
  const parsedPortionCount = Number(portionCount);
  const hasPortionCount = Number.isInteger(parsedPortionCount) && parsedPortionCount > 0;
  const payload = useMemo(() => buildTechnicalSheetPayload({
    dishName,
    ingredients,
    finalWeightGrams,
    portionCount,
  }), [dishName, ingredients, finalWeightGrams, portionCount]);
  const ingredientsWithoutFullData = ingredients.filter((ingredient) => (
    nutrientFields.some(({ key }) => ingredient.nutritionPer100g[key] === null)
  ));
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;
  const tbcaUrl = `./tabela-tbca.html${dishQuery}&origem=ficha`;

  function persistDraft() {
    try {
      const technicalDraft = {
        dishName,
        ingredients,
        finalWeightGrams,
        portionCount,
        payload,
      };
      writeTechnicalSheetDraft(technicalDraft);
      const ingredientDraft = savedIngredientDraft || {
        dishName,
        allergenStates: {},
        customerIngredients: '',
      };
      writeIngredientDraft({ ...ingredientDraft, ingredients });
      setError('');
      return true;
    } catch (storageError) {
      setError('Não foi possível salvar a ficha técnica neste navegador.');
      console.error('Falha ao salvar a ficha técnica.', storageError);
      return false;
    }
  }

  useEffect(() => {
    persistDraft();
  }, [dishName, ingredients, finalWeightGrams, portionCount]);

  function updateAmount(id, amountGrams) {
    setIngredients((current) => current.map((ingredient) => (
      ingredient.id === id ? { ...ingredient, amountGrams } : ingredient
    )));
  }

  function goBackToIngredients(event) {
    if (!persistDraft()) event.preventDefault();
  }

  function publishSheet() {
    if (persistDraft()) window.location.assign('./novo-prato.html');
  }

  return (
    <div className="merchant-site technical-site">
      <Sidebar page="menu" />
      <main className="main technical-page">
        <header className="technical-page-header">
          <div>
            <p className="technical-breadcrumb">
              <a href="./cardapio.html">Cardápio</a><span>›</span>{dishName}
            </p>
            <h1>Ficha técnica</h1>
            <p>Digite a quantidade dos ingredientes. Os valores são calculados automaticamente.</p>
          </div>
          <button type="button" onClick={() => setPreviewOpen(true)}>Pré-visualizar no app</button>
        </header>

        <Stepper dishName={dishName} />
        <NutritionSummary nutrition={nutrition} hasPortionCount={hasPortionCount} />

        <div className="technical-sheet-layout">
          <section className="technical-table-card" aria-labelledby="portion-ingredients-title">
            <header>
              <h2 id="portion-ingredients-title">Ingredientes do prato</h2>
              <a href={tbcaUrl}>+ Adicionar ingrediente</a>
            </header>
            <div className="technical-table-scroll">
              <table className="technical-table technical-ingredient-table">
                <thead>
                  <tr>
                    <th scope="col">Ingrediente</th>
                    <th scope="col">Quantidade</th>
                    <th scope="col">Kcal</th>
                    <th scope="col">Carb.</th>
                    <th scope="col">Prot.</th>
                    <th scope="col">Gord.</th>
                    <th scope="col">Outros</th>
                  </tr>
                </thead>
                <tbody>
                  {ingredients.map((ingredient) => {
                    const ingredientNutrition = calculateIngredientNutrients(ingredient);
                    const preparationLabel = preparationStates.find(
                      (state) => state.value === ingredient.preparationState,
                    )?.label || 'Preparo não informado';
                    return (
                      <tr key={ingredient.id}>
                        <th scope="row">
                          <strong>{ingredient.name || 'Ingrediente sem nome'}</strong>
                          <small>
                            {preparationLabel} · {ingredient.source.type === 'demo-simulated'
                              ? 'Catálogo local'
                              : ingredient.source.name}
                            {ingredient.source.verified || ingredient.source.type === 'demo-simulated'
                              ? ''
                              : ' · não verificada'}
                          </small>
                        </th>
                        <td>
                          <label>
                            <span className="visually-hidden">Quantidade de {ingredient.name} em gramas</span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={ingredient.amountGrams}
                              onChange={(event) => updateAmount(ingredient.id, event.target.value)}
                            />
                            <span className="technical-unit">g</span>
                          </label>
                        </td>
                        <td>{formatResult(ingredientNutrition.energyKcal, 'kcal')}</td>
                        <td>{formatResult(ingredientNutrition.carbohydratesG, 'g')}</td>
                        <td>{formatResult(ingredientNutrition.proteinG, 'g')}</td>
                        <td>{formatResult(ingredientNutrition.totalFatG, 'g')}</td>
                        <td>
                          <details className="technical-ingredient-nutrients">
                            <summary>Ver</summary>
                            <ul>
                              {nutrientFields.slice(4).map(({ key, label, unit }) => (
                                <li key={key}>{label}: {formatResult(ingredientNutrition[key], unit)}</li>
                              ))}
                            </ul>
                          </details>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total da receita</th>
                    <td>
                      {nutrition.ingredientWeightComplete
                        ? `${formatNumber(nutrition.totalIngredientWeightGrams)} g`
                        : nutrition.totalIngredientWeightGrams > 0
                          ? `${formatNumber(nutrition.totalIngredientWeightGrams)} g*`
                          : '—*'}
                    </td>
                    <td>{formatResult(nutrition.total.energyKcal, 'kcal')}</td>
                    <td>{formatResult(nutrition.total.carbohydratesG, 'g')}</td>
                    <td>{formatResult(nutrition.total.proteinG, 'g')}</td>
                    <td>{formatResult(nutrition.total.totalFatG, 'g')}</td>
                    <td>—</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {ingredientsWithoutFullData.length > 0 && (
              <p className="technical-data-warning" role="status">
                Alguns valores não foram informados para: {ingredientsWithoutFullData
                  .map(({ name }) => name || 'ingrediente sem nome').join(', ')}.
                Os cálculos correspondentes aparecem como parciais ou indisponíveis.
              </p>
            )}
            {ingredients.length === 0 && (
              <p className="technical-data-warning">Adicione ingredientes para calcular os valores do prato.</p>
            )}
          </section>

          <aside className="technical-sheet-sidebar">
            <section className="technical-yield-fields" aria-label="Peso e número de porções">
              <h2>Complete a ficha</h2>
              <label>
                <span>Peso do prato pronto</span>
                <span>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    placeholder="Ex.: 500"
                    value={finalWeightGrams}
                    onChange={(event) => setFinalWeightGrams(event.target.value)}
                  />
                  <small>g</small>
                </span>
              </label>
              <label>
                <span>Quantas porções rende?</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Ex.: 4"
                  value={portionCount}
                  onChange={(event) => setPortionCount(event.target.value)}
                />
              </label>
              <p>Pese o prato pronto e conte as porções.</p>
            </section>

            <section className="technical-extra-nutrients">
              <h2>{hasPortionCount ? 'Outros valores por porção' : 'Outros valores no prato'}</h2>
              <dl>
                {nutrientFields.slice(4).map(({ key, label, unit }) => (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{formatResult(
                      hasPortionCount ? nutrition.perPortion[key] : nutrition.total[key],
                      unit,
                    )}</dd>
                  </div>
                ))}
                {nutrition.additionalNutrients.map((nutrient) => (
                  <div key={nutrient.id || `${nutrient.name}-${nutrient.unit}`}>
                    <dt>{nutrient.name}</dt>
                    <dd>{formatResult(
                      hasPortionCount ? nutrient.perPortion : nutrient.total,
                      nutrient.unit,
                    )}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>
        </div>

        <details className="technical-payload-details">
          <summary>Detalhes técnicos da ficha</summary>
          <p>
            Schema v1: cada ingrediente leva identificador interno e da fonte, preparo, quantidade em gramas,
            referência por 100 g, nutrientes disponíveis e origem. Valores ausentes seguem como null; nutrientes
            adicionais mantêm nome, unidade e valor de referência. Peso final e porções são informados, nunca estimados.
            Este objeto ainda não é enviado nem salvo no backend.
          </p>
          <pre>{JSON.stringify(payload, null, 2)}</pre>
        </details>

        {error && <p className="technical-error" role="alert">{error}</p>}

        <footer className="technical-page-footer">
          <span>Seu rascunho fica salvo neste navegador. A origem dos dados aparece em cada ingrediente.</span>
          <div>
            <a href={`./ingredientes-alergenicos.html${dishQuery}`} onClick={goBackToIngredients}>Voltar</a>
            <button type="button" onClick={publishSheet}>Continuar cadastro</button>
          </div>
        </footer>
      </main>

      {previewOpen && (
        <PreviewDialog
          dishName={dishName}
          nutrition={nutrition}
          ingredients={ingredients}
          hasPortionCount={hasPortionCount}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
