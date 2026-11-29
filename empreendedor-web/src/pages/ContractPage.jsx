import React, { useState } from 'react';
import BrandLink from '../components/BrandLink.jsx';

export default function ContractPage() {
  const [status, setStatus] = useState('');

  function continueToDashboard(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const uncheckedAcknowledgement = form.querySelector(
      'input[name="acknowledgements"]:required:not(:checked)',
    );

    if (uncheckedAcknowledgement) {
      setStatus('Leia o resumo e marque as duas confirmações para continuar.');
      uncheckedAcknowledgement.focus();
      return;
    }

    window.location.href = './painel/index.html';
  }

  return (
    <>
      <header className="site-header business-header">
        <BrandLink />
      </header>

      <main className="contract-main">
        <form
          className="contract-form"
          id="contract-summary-form"
          noValidate
          onChange={() => setStatus('')}
          onSubmit={continueToDashboard}
        >
          <h1 className="contract-title">Resumo do contrato</h1>

          <article
            className="contract-document"
            aria-label="Resumo das condições da parceria"
            tabIndex="0"
          >
            <section className="contract-section">
              <p>
                <strong>Papel da Oullin &amp; Vistoria Nutricional (Intermediação e Apoio)</strong>
              </p>
              <p>
                <strong>Plataforma Digital:</strong> A Oullin atua exclusivamente como intermediadora tecnológica, conectando consumidores com restrições alimentares a microempreendedores parceiros, sem produzir, manipular ou armazenar alimentos.
              </p>
              <p>
                <strong>Vistorias com Nutricionistas Parceiros:</strong> A Oullin promove visitas técnicas iniciais e periódicas com nutricionistas parceiros para verificar a estrutura e orientar sobre protocolos contra contaminação cruzada.
              </p>
              <p>
                <strong>Caráter Orientativo:</strong> Essas vistorias têm natureza estritamente educativa e preventiva, não substituindo a fiscalização oficial nem o licenciamento obrigatório da Vigilância Sanitária (ANVISA/COVISA).
              </p>
            </section>
            <section className="contract-section">
              <p>
                <strong>Alertas Críticos: Responsabilidade Exclusiva do Estabelecimento</strong>
              </p>
              <p>
                <strong>A Vistoria é um &quot;Retrato do Momento&quot;:</strong> A avaliação do nutricionista parceiro atesta apenas as condições observadas no dia da visita. A manutenção diária e ininterrupta dos protocolos durante o preparo de cada pedido é dever exclusivo do restaurante.
              </p>
              <p>
                <strong>Risco de Alergênicos e Contaminação Cruzada:</strong> O estabelecimento assume 100% da responsabilidade civil, administrativa e criminal por reações alérgicas, intoxicações ou falhas na higienização de utensílios, superfícies e equipamentos.
              </p>
              <p>
                <strong>Troca de Insumos e Cardápio:</strong> A validação nutricional cobre apenas os produtos auditados. Caso o parceiro altere a marca de algum ingrediente (que possa conter traços de leite, glúten, soja, amendoim, etc.) ou modifique receitas sem avisar e atualizar na plataforma, responderá integralmente por qualquer dano causado ao cliente.
              </p>
              <p>
                <strong>Cumprimento do Plano de Adequação:</strong> O parceiro obriga-se a manter as adequações exigidas pelo nutricionista e a cumprir todas as normas da ANVISA (RDC 216/2004 e RDC 26/2015). O descumprimento gera suspensão imediata na plataforma e direito de regresso caso a Oullin seja acionada judicialmente por falha operacional da cozinha.
              </p>
            </section>
          </article>

          <div className="contract-acknowledgements">
            <label
              className="contract-acknowledgement"
              htmlFor="acknowledge-inspection"
            >
              <input
                id="acknowledge-inspection"
                name="acknowledgements"
                type="checkbox"
                value="inspection"
                required
                aria-describedby="contract-summary-status"
              />
              <span>
                Estou ciente de que as vistorias dos nutricionistas parceiros da
                Oullin são orientativas e não substituem a fiscalização ou o
                licenciamento da Vigilância Sanitária.
              </span>
            </label>

            <label
              className="contract-acknowledgement"
              htmlFor="acknowledge-responsibility"
            >
              <input
                id="acknowledge-responsibility"
                name="acknowledgements"
                type="checkbox"
                value="responsibility"
                required
                aria-describedby="contract-summary-status"
              />
              <span>
                Declaro que a operação diária, o controle de alergênicos, a atualização dos ingredientes e os riscos sanitários são de minha responsabilidade integral e exclusiva.
              </span>
            </label>
          </div>

          <p
            className="contract-summary-status"
            id="contract-summary-status"
            role="status"
            hidden={!status}
          >
            {status}
          </p>
        </form>
      </main>

      <footer className="account-footer contract-footer">
        <button
          className="continue-button"
          type="submit"
          form="contract-summary-form"
        >
          Continuar
        </button>
      </footer>
    </>
  );
}
