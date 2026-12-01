import React, { useEffect, useState } from 'react';
import { Sidebar } from './DashboardPages.jsx';
import cuttingBoardImage from '../../assets/utensils/dedicated-cutting-board.png';
import kitchenKnifeImage from '../../assets/utensils/dedicated-kitchen-knife.png';
import fryingPanImage from '../../assets/utensils/dedicated-frying-pan.png';
import servingToolsImage from '../../assets/utensils/dedicated-serving-tools.png';
import servingTongsImage from '../../assets/utensils/dedicated-serving-tongs.png';
import spatulaImage from '../../assets/utensils/dedicated-spatula.png';
import mixingBowlImage from '../../assets/utensils/dedicated-mixing-bowl.png';
import bakingDishImage from '../../assets/utensils/dedicated-baking-dish.png';
import uploadImageIcon from '../../assets/dedicated-utensil-upload.png';

const stages = [
  { value: 'raw', label: 'Ingredientes crus' },
  { value: 'prep', label: 'Preparo' },
  { value: 'serve', label: 'Servir' },
];

const utensilImages = {
  board: cuttingBoardImage,
  knife: kitchenKnifeImage,
  pan: fryingPanImage,
  serving: servingToolsImage,
  tongs: servingTongsImage,
  spatula: spatulaImage,
  bowl: mixingBowlImage,
  bakingDish: bakingDishImage,
};

const utensilCatalogAssets = import.meta.glob('../../assets/utensils/library/*.png', {
  eager: true,
  import: 'default',
});

const utensilCatalog = [
  { id: 'pot', name: 'Panela', file: 'pot.png', icon: 'pan' },
  { id: 'colander', name: 'Escorredor', file: 'colander.png', icon: 'bowl' },
  { id: 'fine-sieve', name: 'Peneira', file: 'fine-sieve.png', icon: 'bowl' },
  { id: 'mixing-bowl', name: 'Tigela de inox', file: 'mixing-bowl.png', icon: 'bowl' },
  { id: 'grater', name: 'Ralador', file: 'grater.png', icon: 'spatula' },
  { id: 'peeler', name: 'Descascador', file: 'peeler.png', icon: 'knife' },
  { id: 'whisk', name: 'Batedor de arame', file: 'whisk.png', icon: 'serving' },
  { id: 'wooden-spoon', name: 'Colher de madeira', file: 'wooden-spoon.png', icon: 'spatula' },
  { id: 'ladle', name: 'Concha', file: 'ladle.png', icon: 'serving' },
  { id: 'kitchen-scissors', name: 'Tesoura culinária', file: 'kitchen-scissors.png', icon: 'knife' },
  { id: 'frying-pan', name: 'Frigideira', file: 'frying-pan.png', icon: 'pan' },
  { id: 'fryer-basket', name: 'Cesto para fritura', file: 'fryer-basket.png', icon: 'pan' },
  { id: 'skimmer', name: 'Escumadeira', file: 'skimmer.png', icon: 'serving' },
  { id: 'griddle', name: 'Chapa', file: 'griddle.png', icon: 'pan' },
  { id: 'grill-rack', name: 'Grelha', file: 'grill-rack.png', icon: 'bakingDish' },
  { id: 'oven', name: 'Forno elétrico', file: 'oven.png', icon: 'bakingDish' },
  { id: 'baking-dish', name: 'Assadeira retangular', file: 'baking-dish.png', icon: 'bakingDish' },
  { id: 'round-pan', name: 'Forma redonda', file: 'round-pan.png', icon: 'bakingDish' },
  { id: 'glass-container', name: 'Pote de vidro', file: 'glass-container.png', icon: 'bowl' },
  { id: 'rolling-pin', name: 'Rolo de massa', file: 'rolling-pin.png', icon: 'spatula' },
  { id: 'basting-brush', name: 'Pincel culinário', file: 'basting-brush.png', icon: 'serving' },
  { id: 'pastry-bag', name: 'Saco de confeitar', file: 'pastry-bag.png', icon: 'serving' },
  { id: 'metal-spatula', name: 'Espátula metálica', file: 'metal-spatula.png', icon: 'spatula' },
  { id: 'pizza-cutter', name: 'Cortador de pizza', file: 'pizza-cutter.png', icon: 'knife' },
  { id: 'deep-colander', name: 'Escorredor com alças', file: 'deep-colander.png', icon: 'bowl' },
  { id: 'silicone-tongs', name: 'Pegador de silicone', file: 'silicone-tongs.png', icon: 'tongs' },
  { id: 'rice-spoon', name: 'Colher para servir', file: 'rice-spoon.png', icon: 'serving' },
  { id: 'chef-knife', name: 'Faca de chef', file: 'chef-knife.png', icon: 'knife' },
  { id: 'bamboo-mat', name: 'Esteira de bambu', file: 'bamboo-mat.png', icon: 'board' },
  { id: 'rice-paddle', name: 'Colher para arroz', file: 'rice-paddle.png', icon: 'serving' },
  { id: 'chopsticks', name: 'Hashis', file: 'chopsticks.png', icon: 'serving' },
  { id: 'can-opener', name: 'Abridor de latas', file: 'can-opener.png', icon: 'knife' },
  { id: 'corkscrew', name: 'Saca-rolhas', file: 'corkscrew.png', icon: 'knife' },
  { id: 'blender-cup', name: 'Copo de liquidificador', file: 'blender-cup.png', icon: 'bowl' },
  { id: 'cocktail-shaker', name: 'Coqueteleira', file: 'cocktail-shaker.png', icon: 'bowl' },
  { id: 'coffee-maker', name: 'Cafeteira', file: 'coffee-maker.png', icon: 'bowl' },
  { id: 'kettle', name: 'Chaleira', file: 'kettle.png', icon: 'bowl' },
  { id: 'dinner-plate', name: 'Prato', file: 'dinner-plate.png', icon: 'bakingDish' },
  { id: 'ceramic-bowl', name: 'Tigela', file: 'ceramic-bowl.png', icon: 'bowl' },
  { id: 'oval-platter', name: 'Travessa oval', file: 'oval-platter.png', icon: 'bakingDish' },
  { id: 'baking-tray', name: 'Bandeja de forno', file: 'baking-tray.png', icon: 'bakingDish' },
  { id: 'metal-tongs', name: 'Pegador de alimentos', file: 'metal-tongs.png', icon: 'tongs' },
  { id: 'food-container', name: 'Pote com tampa', file: 'food-container.png', icon: 'bowl' },
].map((utensil) => ({
  ...utensil,
  src: utensilCatalogAssets[`../../assets/utensils/library/${utensil.file}`],
}));

const initialUtensils = [
  {
    id: 'cutting-board',
    name: 'Tábua de corte',
    description: 'Usada para apoiar e preparar os ingredientes do prato.',
    stage: 'raw',
    exclusive: true,
    icon: 'board',
  },
  {
    id: 'kitchen-knife',
    name: 'Faca de cozinha',
    description: 'Usada para cortar e preparar os ingredientes do prato.',
    stage: 'raw',
    exclusive: true,
    icon: 'knife',
  },
  {
    id: 'frying-pan',
    name: 'Panela ou frigideira',
    description: 'Usada durante o preparo do prato.',
    stage: 'prep',
    exclusive: true,
    icon: 'pan',
  },
  {
    id: 'serving-tools',
    name: 'Pegador e espátula',
    description: 'Usados para montar e servir o prato.',
    stage: 'serve',
    exclusive: true,
    icon: 'serving',
  },
];

const initialCareSteps = [
  'Separar ingredientes crus dos alimentos prontos.',
  'Higienizar tábua, faca e superfícies após o uso.',
  'Usar utensílios limpos para montar e servir o prato.',
];
const utensilsStorageKey = 'oullin-dedicated-utensils';

function readSavedUtensils(dishName) {
  try {
    const saved = sessionStorage.getItem(utensilsStorageKey);
    if (!saved) return null;

    const parsed = JSON.parse(saved);
    if (
      parsed?.dishName === dishName &&
      Array.isArray(parsed.utensils) &&
      Array.isArray(parsed.careSteps)
    ) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.error('Não foi possível recuperar os utensílios salvos.', error);
    return null;
  }
}

function getDefaultUtensilImage(utensil) {
  const name = utensil.name.toLocaleLowerCase('pt-BR');

  if (name.includes('faca')) return utensilImages.knife;
  if (name.includes('tábua')) return utensilImages.board;
  if (name.includes('frigideira') || name.includes('panela')) return utensilImages.pan;
  if (name.includes('tigela')) return utensilImages.bowl;
  if (name.includes('assadeira')) return utensilImages.bakingDish;
  if (name.includes('pegador') && name.includes('espátula')) return utensilImages.serving;
  if (name.includes('pegador')) return utensilImages.tongs;
  if (name.includes('espátula')) return utensilImages.spatula;

  return utensilImages[utensil.icon] || utensilImages.board;
}

function UtensilArtwork({ utensil, photo }) {
  return (
    <img
      className="utensil-art"
      src={photo || getDefaultUtensilImage(utensil)}
      alt=""
    />
  );
}

function UtensilCard({ utensil, onEdit, onDelete }) {
  return (
    <article className="utensil-card">
      <UtensilArtwork utensil={utensil} photo={utensil.photo} />
      <div className="utensil-card-heading">
        <h3>{utensil.name}</h3>
        <span className={`utensil-stage-tag is-${utensil.stage}`}>
          {stages.find((stage) => stage.value === utensil.stage)?.label}
        </span>
      </div>
      <p>{utensil.description}</p>
      <div className="utensil-card-actions">
        <button type="button" onClick={() => onEdit(utensil)}>Editar</button>
        <button
          type="button"
          className="utensil-delete"
          aria-label={`Excluir ${utensil.name}`}
          onClick={() => onDelete(utensil.id)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 6h10M8 6V4h4v2m-6 0 .6 10h6.8L14 6m-5 3v4m2-4v4" />
          </svg>
        </button>
      </div>
    </article>
  );
}

export default function UtensilsPage() {
  const dishName = new URLSearchParams(window.location.search).get('prato') || 'Marmita de frango';
  const [savedUtensils] = useState(() => readSavedUtensils(dishName));
  const [utensils, setUtensils] = useState(() => savedUtensils?.utensils || initialUtensils);
  const [careSteps, setCareSteps] = useState(() => savedUtensils?.careSteps || initialCareSteps);
  const [form, setForm] = useState({
    name: '',
    description: '',
    stage: 'raw',
    exclusive: true,
    icon: 'board',
  });
  const [photo, setPhoto] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const draftUtensil = {
    id: editingId || 'draft-utensil',
    name: form.name.trim() || 'Novo utensílio',
    description: form.description.trim() || 'Descrição ainda não informada.',
    stage: form.stage,
    exclusive: form.exclusive,
    icon: form.icon,
    photo,
  };
  const hasDraftContent = Boolean(form.name.trim() || form.description.trim() || photo);
  const previewUtensils = editingId
    ? utensils.map((utensil) => (utensil.id === editingId ? draftUtensil : utensil))
    : hasDraftContent
      ? [...utensils, draftUtensil]
      : utensils;
  const matchingUtensils = utensilCatalog.filter((utensil) => (
    utensil.name.toLocaleLowerCase('pt-BR').includes(librarySearch.trim().toLocaleLowerCase('pt-BR'))
  ));

  useEffect(() => {
    try {
      sessionStorage.setItem(
        utensilsStorageKey,
        JSON.stringify({ dishName, utensils, careSteps }),
      );
    } catch (storageError) {
      setError('Não foi possível salvar automaticamente. Tente remover uma foto.');
      console.error('Falha ao salvar automaticamente os utensílios.', storageError);
    }
  }, [dishName, utensils, careSteps]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    setError('');
    if (!file) {
      setPhoto('');
      return;
    }

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Escolha uma foto JPG ou PNG.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('A foto deve ter no máximo 5 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhoto(reader.result);
      else setError('Não foi possível carregar esta foto. Tente outro arquivo.');
    };
    reader.onerror = () => setError('Não foi possível carregar esta foto. Tente outro arquivo.');
    reader.readAsDataURL(file);
  }

  function chooseCatalogImage(utensil) {
    setPhoto(utensil.src);
    setForm((current) => ({
      ...current,
      name: current.name.trim() ? current.name : utensil.name,
      icon: utensil.icon,
    }));
    setLibraryOpen(false);
    setLibrarySearch('');
    setError('');
  }

  function resetForm() {
    setForm({ name: '', description: '', stage: 'raw', exclusive: true, icon: 'board' });
    setPhoto('');
    setEditingId(null);
    setLibraryOpen(false);
  }

  function saveUtensil(event) {
    event.preventDefault();
    const utensil = {
      id: editingId || `utensil-${Date.now()}`,
      name: form.name.trim(),
      description: form.description.trim(),
      stage: form.stage,
      exclusive: form.exclusive,
      icon: form.icon,
      photo,
    };

    setUtensils((current) => (
      editingId
        ? current.map((item) => (item.id === editingId ? utensil : item))
        : [...current, utensil]
    ));
    setError('');
    resetForm();
  }

  function editUtensil(utensil) {
    setForm({
      name: utensil.name,
      description: utensil.description,
      stage: utensil.stage,
      exclusive: utensil.exclusive,
      icon: utensil.icon,
    });
    setPhoto(utensil.photo || '');
    setEditingId(utensil.id);
  }

  function addCareStep() {
    setCareSteps((current) => [...current, '']);
  }

  function updateCareStep(index, value) {
    setCareSteps((current) => current.map((step, stepIndex) => (
      stepIndex === index ? value : step
    )));
  }

  function saveAndContinue() {
    try {
      sessionStorage.setItem(
        utensilsStorageKey,
        JSON.stringify({ dishName, utensils, careSteps }),
      );
      window.location.assign(`./ingredientes-alergenicos.html?prato=${encodeURIComponent(dishName)}`);
    } catch (storageError) {
      setError('Não foi possível salvar os utensílios neste navegador. Tente remover uma foto.');
      console.error('Falha ao salvar utensílios dedicados.', storageError);
    }
  }

  return (
    <div className="merchant-site utensil-site">
      <Sidebar page="menu" />
      <main className="main utensil-page">
        <header className="utensil-page-header">
          <div>
            <p className="utensil-breadcrumb">
              <a href="./cardapio.html">Cardápio</a><span>›</span>{dishName}
            </p>
            <h1>Utensílios dedicados</h1>
            <p className="utensil-intro">
              Mostre ao cliente quais utensílios você usa só para {dishName.toLowerCase()}.
              Isso aparece no app na tela “Utensílios para {dishName.toLowerCase()}”.
            </p>
          </div>
          <button
            type="button"
            className="utensil-preview-button"
            onClick={() => setPreviewOpen(true)}
          >
            Pré-visualizar no app
          </button>
        </header>

        <ol className="utensil-stepper" aria-label="Etapas do cadastro do prato">
          <li className="is-current"><span>1</span><strong>Utensílios</strong></li>
          <li>
            <a href={`./ingredientes-alergenicos.html?prato=${encodeURIComponent(dishName)}`}>
              <span>2</span>Ingredientes e alergênicos
            </a>
          </li>
          <li>
            <a href={`./ficha-tecnica.html?prato=${encodeURIComponent(dishName)}`}>
              <span>3</span>Ficha técnica
            </a>
          </li>
          <li><span>4</span>Tabela TBCA</li>
        </ol>

        <div className="utensil-workspace">
          <section className="utensil-list-column" aria-label="Utensílios cadastrados">
            <div className="utensil-card-grid">
              {utensils.map((utensil) => (
                <UtensilCard
                  key={utensil.id}
                  utensil={utensil}
                  onEdit={editUtensil}
                  onDelete={(id) => setUtensils((current) => current.filter((item) => item.id !== id))}
                />
              ))}
            </div>

            <section className="utensil-care-panel" aria-labelledby="utensil-care-title">
              <header>
                <h2 id="utensil-care-title">Cuidados durante o preparo</h2>
                <button type="button" onClick={addCareStep}>+ Adicionar cuidado</button>
              </header>
              <ol>
                {careSteps.map((step, index) => (
                  <li key={`care-${index}`}>
                    <span>{index + 1}</span>
                    <input
                      aria-label={`Cuidado ${index + 1}`}
                      value={step}
                      onChange={(event) => updateCareStep(index, event.target.value)}
                    />
                  </li>
                ))}
              </ol>
            </section>
          </section>

          <form className="utensil-form" onSubmit={saveUtensil}>
            <h2>{editingId ? 'Editar utensílio' : 'Novo utensílio'}</h2>
            <label className="utensil-upload">
              <input
                type="file"
                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                onChange={handlePhotoChange}
              />
              {photo ? (
                <img className="utensil-upload-preview" src={photo} alt="Prévia do utensílio" />
              ) : (
                <>
                  <img src={uploadImageIcon} alt="" />
                  <strong>Enviar foto do utensílio</strong>
                  <span>JPG ou PNG, até 5 MB</span>
                </>
              )}
            </label>
            <button
              type="button"
              className="utensil-library-button"
              onClick={() => {
                setLibrarySearch('');
                setLibraryOpen(true);
              }}
            >
              Escolher imagem da grade
            </button>

            <label className="utensil-form-field">
              <span>Nome do utensílio</span>
              <input
                required
                value={form.name}
                onChange={(event) => updateForm('name', event.target.value)}
                placeholder="Ex.: Tábua de corte"
              />
            </label>

            <label className="utensil-form-field">
              <span>Para que é usado</span>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(event) => updateForm('description', event.target.value)}
                placeholder="Ex.: Usada para apoiar e preparar os ingredientes do prato."
              />
            </label>

            <fieldset className="utensil-stage-picker">
              <legend>Etapa em que é usado</legend>
              <div>
                {stages.map((stage) => (
                  <button
                    key={stage.value}
                    type="button"
                    className={form.stage === stage.value ? 'is-selected' : undefined}
                    aria-pressed={form.stage === stage.value}
                    onClick={() => updateForm('stage', stage.value)}
                  >
                    {stage.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="utensil-exclusive">
              <input
                type="checkbox"
                checked={form.exclusive}
                onChange={(event) => updateForm('exclusive', event.target.checked)}
              />
              <span>Uso exclusivo para {dishName.toLowerCase()} (não é compartilhado com outros alimentos)</span>
            </label>

            {error && <p className="utensil-error" role="alert">{error}</p>}

            <div className="utensil-form-actions">
              {editingId && (
                <button type="button" className="utensil-cancel-button" onClick={resetForm}>
                  Cancelar
                </button>
              )}
              <button type="submit">{editingId ? 'Salvar alterações' : 'Salvar utensílio'}</button>
            </div>
          </form>
        </div>

        <footer className="utensil-page-footer">
          <span>{utensils.length} utensílios cadastrados · salvo automaticamente</span>
          <button type="button" onClick={saveAndContinue}>Salvar e continuar</button>
        </footer>
      </main>

      {previewOpen && (
        <div className="utensil-preview-backdrop" role="presentation" onClick={() => setPreviewOpen(false)}>
          <section
            className="utensil-preview-dialog mobile-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="utensil-preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mobile-preview-screen utensil-app-preview">
              <h2 id="utensil-preview-title">Utensílios para {dishName.toLowerCase()}</h2>
              <div className="utensil-app-preview-list">
                {previewUtensils.map((utensil) => (
                  <article className="utensil-app-preview-card" key={utensil.id}>
                    <UtensilArtwork utensil={utensil} photo={utensil.photo} />
                    <div>
                      <header>
                        <strong>{utensil.name}</strong>
                        <span className={`utensil-stage-tag is-${utensil.stage}`}>
                          {stages.find((stage) => stage.value === utensil.stage)?.label}
                        </span>
                      </header>
                      <p>{utensil.description}</p>
                      <small>{utensil.exclusive ? 'Uso exclusivo' : 'Uso compartilhado'}</small>
                    </div>
                  </article>
                ))}
              </div>
              <section className="utensil-app-preview-care">
                <h3>Cuidados durante o preparo</h3>
                <ol>
                  {careSteps.filter((step) => step.trim()).map((step, index) => (
                    <li key={`preview-care-${index}`}>{step}</li>
                  ))}
                </ol>
              </section>
              <MobilePreviewActions onClose={() => setPreviewOpen(false)} />
            </div>
          </section>
        </div>
      )}

      {libraryOpen && (
        <div
          className="utensil-image-library-backdrop"
          role="presentation"
          onClick={() => setLibraryOpen(false)}
        >
          <section
            className="utensil-image-library-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="utensil-image-library-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <h2 id="utensil-image-library-title">Imagens de utensílios</h2>
                <p>Escolha uma imagem da grade ou envie uma foto própria.</p>
              </div>
              <button
                type="button"
                aria-label="Fechar biblioteca de imagens"
                onClick={() => setLibraryOpen(false)}
              >
                ×
              </button>
            </header>
            <label className="utensil-image-library-search">
              <span>Buscar utensílio</span>
              <input
                type="search"
                value={librarySearch}
                onChange={(event) => setLibrarySearch(event.target.value)}
                placeholder="Ex.: panela"
              />
            </label>
            <div className="utensil-image-library-grid">
              {matchingUtensils.map((utensil) => (
                <button
                  type="button"
                  key={utensil.id}
                  className={`utensil-image-option${photo === utensil.src ? ' is-selected' : ''}`}
                  aria-pressed={photo === utensil.src}
                  aria-label={`Selecionar ${utensil.name}`}
                  onClick={() => chooseCatalogImage(utensil)}
                >
                  <img src={utensil.src} alt="" />
                  <span>{utensil.name}</span>
                </button>
              ))}
              {matchingUtensils.length === 0 && <p role="status">Nenhum utensílio encontrado.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function MobilePreviewActions({ onClose }) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <>
      {showHelp && (
        <p className="mobile-preview-help" role="status">
          Para dúvidas sobre este prato, fale com o estabelecimento responsável.
        </p>
      )}
      <footer className="mobile-preview-actions">
        <button type="button" onClick={() => setShowHelp((open) => !open)}>
          Tenho dúvidas
        </button>
        <button type="button" onClick={onClose}>Entendi</button>
      </footer>
    </>
  );
}
