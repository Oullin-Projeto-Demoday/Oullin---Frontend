import React, { useState } from 'react';
import BrandLink from '../components/BrandLink.jsx';
import {
  readEntrepreneurProfile,
  saveEntrepreneurProfile,
} from './entrepreneurProfileStorage.js';

export default function PartnerProgramPage() {
  const [status, setStatus] = useState('');
  const [selectedProgram, setSelectedProgram] = useState(
    () => readEntrepreneurProfile().business.deliveryProgram,
  );

  function continueToContract(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const program = formData.get('deliveryProgram');

    if (program !== 'oullin' && program !== 'own') {
      setStatus('Selecione um programa de parceria para continuar.');
      event.currentTarget
        .querySelector('input[name="deliveryProgram"]')
        .focus();
      return;
    }

    try {
      saveEntrepreneurProfile({
        business: { deliveryProgram: program },
      });
    } catch (error) {
      console.error('Não foi possível salvar o programa de entrega.', error);
      setStatus('Não foi possível salvar sua escolha neste navegador. Tente novamente.');
      return;
    }

    window.location.href = './resumo-contrato.html';
  }

  function updateProgram(event) {
    const program = event.target.value;
    setSelectedProgram(program);
    setStatus('');

    try {
      saveEntrepreneurProfile({
        business: { deliveryProgram: program },
      });
    } catch (error) {
      console.error('Não foi possível salvar o programa de entrega.', error);
      setStatus('Sua escolha não foi salva. Tente novamente antes de continuar.');
    }
  }

  const selectedProgramLabel =
    selectedProgram === 'own' ? 'Entrega própria' : 'Entrega feita pelo Oullin';

  return (
    <>
      <header className="site-header business-header">
        <BrandLink />
      </header>

      <main className="partner-program-main">
        <form
          className="partner-program-form"
          id="partner-program-form"
          onSubmit={continueToContract}
        >
          <h1 className="partner-program-title" id="partner-program-title">
            Selecione um programa de parceria
          </h1>
          <p className="partner-program-intro">
            Esta é uma seleção inicial para configurar sua conta. Escolha quem será
            responsável pelas entregas dos pedidos do seu estabelecimento.
          </p>

          <fieldset
            className="partner-plan-options"
            aria-labelledby="partner-program-title"
          >
            <legend className="visually-hidden">Programa de entrega</legend>

            <label
              className={`partner-plan-card${selectedProgram === 'oullin' ? ' is-selected' : ''}`}
              htmlFor="oullin-delivery"
            >
              <span className="partner-plan-heading">
                <span className="partner-plan-name">Entrega feita pelo Oullin</span>
                <span className="partner-recommendation">Recomendado</span>
                <input
                  id="oullin-delivery"
                  name="deliveryProgram"
                  type="radio"
                  value="oullin"
                  checked={selectedProgram === 'oullin'}
                  onChange={updateProgram}
                  aria-describedby="oullin-delivery-description partner-program-status"
                />
              </span>
              <span
                className="partner-plan-description partner-plan-description-oullin"
                id="oullin-delivery-description"
              >
                <span className="partner-plan-description-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="7" cy="17" r="2.5" />
                    <circle cx="18" cy="17" r="2.5" />
                    <path d="M7 17h5l-2.5-6H14l4 6M12 11 10 7h4l2 4h3" />
                  </svg>
                </span>
                <span>
                  Cuidamos das entregas para você ter mais liberdade e focar no seu
                  negócio.
                </span>
              </span>
              <ol className="partner-benefits">
                <li>Entrega rápida e segura.</li>
                <li>Acompanhamento do pedido.</li>
                <li>Entregadores parceiros.</li>
              </ol>
            </label>

            <label
              className={`partner-plan-card${selectedProgram === 'own' ? ' is-selected' : ''}`}
              htmlFor="own-delivery"
            >
              <span className="partner-plan-heading">
                <span className="partner-plan-name">Entrega própria</span>
                <input
                  id="own-delivery"
                  name="deliveryProgram"
                  type="radio"
                  value="own"
                  checked={selectedProgram === 'own'}
                  onChange={updateProgram}
                  aria-describedby="own-delivery-description partner-program-status"
                />
              </span>
              <span className="partner-plan-description" id="own-delivery-description">
                <span className="partner-plan-description-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4 10h16l-2-5H6l-2 5ZM5 10v9h14v-9M9 19v-5h6v5" />
                    <path d="M4 10c0 1.2.9 2 2 2s2-.8 2-2c0 1.2.9 2 2 2s2-.8 2-2c0 1.2.9 2 2 2s2-.8 2-2c0 1.2.9 2 2 2s2-.8 2-2" />
                  </svg>
                </span>
                <span>Você é responsável por todo o processo de entrega.</span>
              </span>
              <ol className="partner-benefits">
                <li>Controle total das entregas.</li>
                <li>Entregadores da própria loja.</li>
                <li>Definição dos horários e das taxas de entrega.</li>
              </ol>
            </label>
          </fieldset>

          <p
            className="partner-program-status"
            id="partner-program-status"
            role="status"
            hidden={!status}
          >
            {status}
          </p>
        </form>
      </main>

      <footer className="account-footer partner-program-footer">
        <div className="partner-program-footer-inner">
          <a className="partner-program-back" href="./cadastro-mais-informacoes.html">
            Voltar
          </a>
          <div className="partner-program-footer-actions">
            <span className="partner-program-selection" aria-live="polite">
              Selecionado: <strong>{selectedProgramLabel}</strong>
            </span>
            <button
              className="continue-button"
              type="submit"
              form="partner-program-form"
            >
              Continuar <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
