# Frontend da Oullin

Este repositório contém o frontend do protótipo da Oullin, uma plataforma voltada para pessoas com restrições alimentares encontrarem estabelecimentos e refeições adequadas às suas necessidades.

O frontend possui duas partes principais:

- o aplicativo do cliente;
- o portal do empreendedor.

## Como o frontend funciona

### Aplicativo do cliente

O aplicativo foi desenvolvido com React Native e Expo. Ele permite que o usuário:

- informe suas restrições alimentares e preferências;
- navegue pelas opções disponíveis;
- pesquise estabelecimentos;
- visualize refeições e informações dos produtos;
- confirme o endereço;
- adicione itens ao carrinho;
- acompanhe o fluxo de pedido;
- gerencie o perfil da conta.

O usuário navega pelas principais áreas por meio de um menu inferior:

- Início;
- Buscar;
- Pedidos;
- Perfil.

O aplicativo usa dados locais e de demonstração para apresentar o protótipo. Algumas opções de autenticação podem usar contas fictícias ou Firebase, dependendo da configuração.


### Portal do empreendedor

O portal foi desenvolvido com React e Vite. Ele representa a área utilizada pelos estabelecimentos para participar da plataforma.

No protótipo, o empreendedor pode:

- realizar o cadastro;
- informar os dados do estabelecimento;
- confirmar o endereço;
- escolher um programa de entrega;
- visualizar o resumo do contrato;
- acessar um painel com Início, Avaliações, Pedidos e Cardápio;
- buscar, filtrar e cadastrar itens de demonstração no cardápio.

Os arquivos principais ficam em `empreendedor-web/`.

## Dados e navegação

As telas mostram dados simulados e não dependem de um backend completo. Parte das informações é armazenada apenas na memória ou no armazenamento local do dispositivo.

Algumas telas usam serviços externos para melhorar o protótipo:

- ViaCEP para preencher endereço pelo CEP;
- Geoapify para pesquisa de localização;
- OpenStreetMap para exibição de mapas;
- Firebase para autenticação social, quando configurado.



## Principais tecnologias

- React Native;
- Expo;
- React;
- Vite;
- JavaScript;
- HTML;
- CSS.
