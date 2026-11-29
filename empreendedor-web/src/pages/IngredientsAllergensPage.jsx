import React, { useEffect, useState } from 'react';
import { Sidebar } from './DashboardPages.jsx';
import {
  initialCustomerIngredients,
  getInitialIngredients,
  readIngredientDraft,
  readTechnicalSheetDraft,
  writeIngredientDraft,
} from './dishFlowStorage.js';

const allergenOptions = [
  { id: 'gluten', label: 'Glúten', status: 'unknown' },
  { id: 'milk', label: 'Leite', status: 'unknown' },
  { id: 'eggs', label: 'Ovos', status: 'unknown' },
  { id: 'fish', label: 'Peixes', status: 'unknown' },
  { id: 'crustaceans', label: 'Crustáceos', status: 'unknown' },
  { id: 'mollusks', label: 'Moluscos', status: 'unknown' },
  { id: 'peanuts', label: 'Amendoim', status: 'unknown' },
  { id: 'nuts', label: 'Castanhas e nozes', status: 'unknown' },
  { id: 'soy', label: 'Soja', status: 'unknown' },
  { id: 'sesame', label: 'Gergelim', status: 'unknown' },
  { id: 'mustard', label: 'Mostarda', status: 'unknown' },
  { id: 'celery', label: 'Aipo', status: 'unknown' },
  { id: 'sulfites', label: 'Sulfitos', status: 'unknown' },
  { id: 'lupin', label: 'Tremoço', status: 'unknown' },
];

const allergenStatusOptions = [
  { value: 'unknown', label: 'Não informado' },
  { value: 'none', label: 'Não contém' },
  { value: 'traces', label: 'Pode conter' },
  { value: 'contains', label: 'Contém' },
];

const legacyAllergenIds = {
  milk: 'lactose',
  eggs: 'egg',
  crustaceans: 'shellfish',
};

function getAllergenStates(savedStates) {
  return Object.fromEntries(allergenOptions.map(({ id, status }) => {
    const savedStatus = savedStates?.[id] ?? savedStates?.[legacyAllergenIds[id]];
    return [id, allergenStatusOptions.some((option) => option.value === savedStatus) ? savedStatus : status];
  }));
}

function Stepper({ dishName }) {
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;
  const technicalSheetUrl = `./ficha-tecnica.html${dishQuery}`;
  const tbcaUrl = `./tabela-tbca.html${dishQuery}&origem=ingredientes`;
  return (
    <ol className="ingredient-stepper" aria-label="Etapas do cadastro do prato">
      <li className="is-complete">
        <a href={`./utensilios.html${dishQuery}`}>
          <span aria-hidden="true">✓</span>Utensílios
        </a>
      </li>
      <li className="is-current" aria-current="step">
        <span>2</span><strong>Ingredientes e alergênicos</strong>
      </li>
      <li><a href={technicalSheetUrl}><span>3</span>Ficha técnica</a></li>
      <li><a href={tbcaUrl}><span>4</span>Tabela TBCA</a></li>
    </ol>
  );
}

function IngredientRow({ dishName, ingredient, onChange, onDelete }) {
  const tbcaUrl = `./tabela-tbca.html?prato=${encodeURIComponent(dishName)}&item=${encodeURIComponent(ingredient.id)}&nome=${encodeURIComponent(ingredient.name)}&origem=ingredientes`;
  return (
    <li className="ingredient-row">
      <span className="ingredient-bullet" aria-hidden="true" />
      <strong>{ingredient.name}</strong>
      <label>
        <span className="visually-hidden">Quantidade de {ingredient.name} em gramas</span>
        <input
          type="number"
          min="1"
          step="1"
          value={ingredient.amountGrams ?? ingredient.amount ?? ''}
          onChange={(event) => onChange(ingredient.id, event.target.value)}
        />
        <span>g</span>
      </label>
      <a href={tbcaUrl}>
        Fonte e nutrientes
      </a>
      <button
        type="button"
        aria-label={`Remover ${ingredient.name}`}
        onClick={() => onDelete(ingredient.id)}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 6h10M8 6V4h4v2m-6 0 .6 10h6.8L14 6m-5 3v4m2-4v4" />
        </svg>
      </button>
    </li>
  );
}

function AllergenRow({ allergen, status, onChange }) {
  return (
    <li className="ingredient-allergen-row">
      <strong>{allergen.label}</strong>
      <div role="group" aria-label={`Status de ${allergen.label}`}>
        {allergenStatusOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={status === option.value ? `is-${option.value}` : undefined}
            aria-pressed={status === option.value}
            onClick={() => onChange(allergen.id, option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </li>
  );
}

function IngredientsPreviewDialog({
  dishName,
  ingredients,
  allergenStates,
  customerIngredients,
  onClose,
}) {
  const [expandedIngredients, setExpandedIngredients] = useState([]);
  const [showHelp, setShowHelp] = useState(false);
  const statusLabels = {
    unknown: 'Não informado',
    none: 'Não contém',
    traces: 'Pode conter',
    contains: 'Contém',
  };

  function toggleIngredient(id) {
    setExpandedIngredients((current) => (
      current.includes(id)
        ? current.filter((ingredientId) => ingredientId !== id)
        : [...current, id]
    ));
  }

  return (
    <div className="ingredients-preview-backdrop" role="presentation" onClick={onClose}>
      <section
        className="ingredients-preview-dialog mobile-preview-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Prévia de ingredientes e alergênicos de ${dishName}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mobile-preview-screen ingredients-app-preview">
          <header className="ingredients-app-preview-header">
            <h2 id="ingredients-preview-title">Ingredientes e alergênicos</h2>
            <p>Saiba exatamente o que compõe sua refeição.</p>
          </header>
          <section className="ingredients-app-preview-card" aria-labelledby="composition-preview-title">
            <h3 id="composition-preview-title">Composição da marmita</h3>
            <ul className="ingredients-app-preview-list">
              {ingredients.map((ingredient) => {
                const isExpanded = expandedIngredients.includes(ingredient.id);
                return (
                  <li key={ingredient.id}>
                    <span aria-hidden="true">•</span>
                    <div>
                      <strong>{ingredient.name}</strong>
                      <button type="button" onClick={() => toggleIngredient(ingredient.id)}>
                        {isExpanded ? 'Ver menos' : 'Ver mais'}
                      </button>
                      {isExpanded && (
                        <small>{ingredient.amountGrams ?? ingredient.amount ?? '—'} g na porção.</small>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="ingredients-app-preview-note">
              Ingredientes completos informados pelo responsável: {customerIngredients}
            </p>
          </section>

          <section className="ingredients-app-preview-card" aria-labelledby="allergens-preview-title">
            <h3 id="allergens-preview-title">Confira antes de consumir</h3>
            <ul className="allergens-app-preview-list">
              {allergenOptions.map((allergen) => {
                const status = allergenStates[allergen.id];
                return (
                  <li key={allergen.id}>
                    <span>{allergen.label}</span>
                    <strong className={`is-${status}`}>{statusLabels[status]}</strong>
                  </li>
                );
              })}
            </ul>
            <p className="allergens-app-preview-note">
              Informações de alergênicos e risco de contaminação cruzada devem ser confirmadas com o responsável.
            </p>
          </section>
          {showHelp && (
            <p className="mobile-preview-help" role="status">
              Confirme as informações de alergênicos com o estabelecimento antes de consumir.
            </p>
          )}
          <footer className="mobile-preview-actions">
            <button type="button" onClick={() => setShowHelp((open) => !open)}>Tenho dúvidas</button>
            <button type="button" onClick={onClose}>Entendi</button>
          </footer>
        </div>
      </section>
    </div>
  );
}

export default function IngredientsAllergensPage() {
  const dishName = new URLSearchParams(window.location.search).get('prato') || 'Marmita de frango';
  const [savedDraft] = useState(() => readIngredientDraft(dishName));
  const [savedTechnicalDraft] = useState(() => readTechnicalSheetDraft(dishName));
  const [ingredients, setIngredients] = useState(
    () => savedDraft?.ingredients
      || savedTechnicalDraft?.ingredients
      || getInitialIngredients(dishName),
  );
  const [allergenStates, setAllergenStates] = useState(() => (
    getAllergenStates(savedDraft?.allergenStates)
  ));
  const [customerIngredients, setCustomerIngredients] = useState(
    () => savedDraft?.customerIngredients || initialCustomerIngredients,
  );
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    try {
      writeIngredientDraft({ dishName, ingredients, allergenStates, customerIngredients });
    } catch (storageError) {
      setError('Não foi possível salvar automaticamente. Tente remover alguns ingredientes.');
      console.error('Falha ao salvar ingredientes e alergênicos.', storageError);
    }
  }, [dishName, ingredients, allergenStates, customerIngredients]);

  const containedCount = Object.values(allergenStates).filter((status) => status === 'contains').length;
  const dishQuery = `?prato=${encodeURIComponent(dishName)}`;

  function updateIngredientAmount(id, amount) {
    setIngredients((current) => current.map((ingredient) => (
      ingredient.id === id ? { ...ingredient, amountGrams: amount } : ingredient
    )));
  }

  function removeIngredient(id) {
    setIngredients((current) => current.filter((ingredient) => ingredient.id !== id));
  }

  function updateAllergen(id, status) {
    setAllergenStates((current) => ({ ...current, [id]: status }));
  }

  function persistIngredients() {
    try {
      writeIngredientDraft({ dishName, ingredients, allergenStates, customerIngredients });
      return true;
    } catch (storageError) {
      setError('Não foi possível salvar os ingredientes neste navegador.');
      console.error('Falha ao salvar ingredientes e alergênicos.', storageError);
      return false;
    }
  }

  function saveAndContinue() {
    if (!persistIngredients()) return;
    window.location.assign(`./ficha-tecnica.html?prato=${encodeURIComponent(dishName)}`);
  }

  function goBackToUtensils(event) {
    if (!persistIngredients()) event.preventDefault();
  }

  return (
    <div className="merchant-site ingredients-site">
      <Sidebar page="menu" />
      <main className="main ingredients-page">
        <header className="ingredients-page-header">
          <div>
            <p className="ingredients-breadcrumb">
              <a href="./cardapio.html">Cardápio</a><span>›</span>{dishName}
            </p>
            <h1>Ingredientes e alergênicos</h1>
            <p>
              Informe o que compõe a marmita. O cliente vê isso como “Saiba exatamente o que compõe sua refeição”.
            </p>
          </div>
          <button type="button" onClick={() => setPreviewOpen(true)}>
            Pré-visualizar no app
          </button>
        </header>

        <Stepper dishName={dishName} />

        <div className="ingredients-workspace">
          <section className="ingredients-composition" aria-labelledby="composition-title">
            <h2 id="composition-title">Composição da marmita</h2>
            <p className="ingredient-hint">
              Para cadastrar uma composição com quantidade, preparo, nutrientes e fonte, use o formulário da ficha nutricional.
            </p>
            <a
              className="ingredient-register-link"
              href={`./tabela-tbca.html?prato=${encodeURIComponent(dishName)}&origem=ingredientes`}
            >
              Cadastrar ingrediente e informar nutrientes
            </a>

            <ul className="ingredient-list">
              {ingredients.map((ingredient) => (
                <IngredientRow
                  key={ingredient.id}
                  dishName={dishName}
                  ingredient={ingredient}
                  onChange={updateIngredientAmount}
                  onDelete={removeIngredient}
                />
              ))}
            </ul>

            <label className="customer-ingredients-field">
              <span>Ingredientes completos (texto exibido ao cliente)</span>
              <textarea
                value={customerIngredients}
                onChange={(event) => setCustomerIngredients(event.target.value)}
                rows={3}
              />
            </label>
            <p className="ingredient-hint">Ingredientes completos informados pelo responsável.</p>
          </section>

          <section className="ingredients-allergens" aria-labelledby="allergen-title">
            <h2 id="allergen-title">Confira antes de consumir</h2>
            <div className="allergen-legend">
              <span><i className="is-contained" />Contém</span>
              <span><i className="is-traces" />Pode conter traços (contaminação cruzada)</span>
            </div>
            <ul>
              {allergenOptions.map((allergen) => (
                <AllergenRow
                  key={allergen.id}
                  allergen={allergen}
                  status={allergenStates[allergen.id]}
                  onChange={updateAllergen}
                />
              ))}
            </ul>
            <p className="allergen-warning">
              Informações de alergênicos e risco de contaminação cruzada devem ser confirmadas com o responsável.
            </p>
          </section>
        </div>

        {error && <p className="ingredient-error" role="alert">{error}</p>}

        <footer className="ingredients-page-footer">
          <span>
            {ingredients.length} {ingredients.length === 1 ? 'ingrediente' : 'ingredientes'} · {containedCount}{' '}
            {containedCount === 1 ? 'item marcado' : 'itens marcados'} como “Contém”
          </span>
          <div>
            <a href={`./utensilios.html${dishQuery}`} onClick={goBackToUtensils}>Voltar</a>
            <button type="button" onClick={saveAndContinue}>Salvar e continuar</button>
          </div>
        </footer>
      </main>

      {previewOpen && (
        <IngredientsPreviewDialog
          dishName={dishName}
          ingredients={ingredients}
          allergenStates={allergenStates}
          customerIngredients={customerIngredients}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
