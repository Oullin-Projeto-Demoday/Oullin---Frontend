import React, { useState } from 'react';
import BrandLink from '../components/BrandLink.jsx';
import {
  readEntrepreneurProfile,
  saveEntrepreneurProfile,
} from './entrepreneurProfileStorage.js';

export default function BusinessDetailsPage() {
  const [profile] = useState(readEntrepreneurProfile);
  const [status, setStatus] = useState('');

  function continueToProgram(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    try {
      saveEntrepreneurProfile({
        business: {
          cnpj: String(formData.get('cnpj') || '').trim(),
          legalName: String(formData.get('legalName') || '').trim(),
          category: String(formData.get('category') || '').trim(),
        },
      });
    } catch (error) {
      console.error('Não foi possível salvar os dados complementares do estabelecimento.', error);
      setStatus('Não foi possível salvar os dados do perfil neste navegador.');
      return;
    }
    window.location.href = './programa-parceria.html';
  }

  return (
    <>
      <header className="site-header account-header business-header">
        <BrandLink />
      </header>

      <main className="business-main">
        <form
          className="business-form business-details-form"
          id="additional-business-form"
          onSubmit={continueToProgram}
          onChange={() => setStatus('')}
        >
          <h1 className="business-title">
            Preencha mais informações
            <br />
            sobre seu estabelecimento
          </h1>
          <p className="business-intro">
            Preencha as informações a seguir para gerar a página do seu estabelecimento virtual
          </p>
          {status && <p className="business-prototype-note" role="alert">{status}</p>}

          <div className="business-details-fields">
            <label className="business-field" htmlFor="business-cnpj">
              CNPJ:
              <input
                className="business-input"
                id="business-cnpj"
                name="cnpj"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="00.000.000/0000-00"
                maxLength={18}
                defaultValue={profile.business.cnpj}
              />
            </label>

            <label className="business-field" htmlFor="business-legal-name">
              Razão social
              <input
                className="business-input"
                id="business-legal-name"
                name="legalName"
                type="text"
                autoComplete="organization"
                defaultValue={profile.business.legalName}
              />
            </label>

            <label
              className="business-field business-category-field"
              htmlFor="business-category"
            >
              Categoria principal
              <input
                className="business-input"
                id="business-category"
                name="category"
                type="text"
                placeholder="Categoria principal"
                defaultValue={profile.business.category}
              />
            </label>
          </div>

        </form>
      </main>

      <footer className="bottom-bars account-footer">
        <button
          className="continue-button"
          type="submit"
          form="additional-business-form"
        >
          Continuar
        </button>
      </footer>
    </>
  );
}
