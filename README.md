# Minimercado Guindane — Front-end Web

Vitrine digital e sistema de pedidos online desenvolvido em **React + Vite** para o **Minimercado Guindane** (Volta Redonda - RJ). A aplicação oferece catálogo categorizado com 200 itens, imagens ilustrativas em SVG geradas dinamicamente, cálculo automático de frete e brinde surpresa, coleta completa de endereço de entrega e envio de comprovante formatado via WhatsApp.

---

## Demonstração e Infraestrutura

- **Front-end (Static Site):** `[https://minimercado-front.onrender.com](https://minimercado-front.onrender.com)`
- **API Back-end (Spring Boot):** `[https://mercado-guindane-cp-api.onrender.com](https://mercado-guindane-cp-api.onrender.com)`

---

## Funcionalidades Principais

- **Catálogo com 200 Produtos e Imagens Ilustrativas:**
  - Integração com a API REST para listar itens reais em estoque e complementação visual até 200 produtos variados (*Mercearia*, *Bebidas*, *Laticínios e Frios*, *Hortifruti e Padaria*, *Limpeza*, *Higiene Pessoal* e *Açougue e Congelados*). Itens ilustrativos são identificados e não podem ser adicionados à sacola.
  - Geração dinâmica de imagens ilustrativas temáticas em **SVG Data URI** (`src/utils/produtoImagem.js`), garantindo carregamento instantâneo e sem dependência de links externos.
  - Busca em tempo real por nome, filtro por categoria e indicadores visuais de estoque (`ESGOTADO` e `ÚLTIMAS UNIDADES`).
- **Regras Automáticas de Entrega e Benefícios:**
  - **Prazo estimado:** Entrega em até **2 horas** após a confirmação do pedido.
  - **Faixas de taxa de entrega:**
    - Pedidos até **R$ 30,00**: taxa de **R$ 3,00**.
    - Pedidos de **R$ 30,01 a R$ 50,00**: taxa de **R$ 2,00**.
    - Pedidos acima de **R$ 50,00**: **Entrega GRÁTIS**.
  - **Brinde Surpresa:** Pedidos acima de **R$ 300,00** incluem automaticamente um **Brinde Surpresa**.
- **Cadastro de Clientes e Endereço Completo:**
  - Registro local de clientes com persistência no navegador (`localStorage`), máscara automática de WhatsApp `(24) 99999-9999` e CEP `00000-000`.
  - Coleta detalhada de **Rua / Logradouro**, **Número**, **CEP**, **Bairro / Localidade (Volta Redonda - RJ)** e **Complemento / Referência**, com preenchimento automático na sacola ao selecionar um cliente.
- **Comprovante Inteligente para WhatsApp:**
  - Geração de link direto (`wa.me`) com resumo itemizado, endereço estruturado em linhas, valores totais, previsão de entrega e aviso de segurança (pagamento antecipado pelo site e entregadores uniformizados e registrados).
- **Modo Cliente vs. Modo Gestão (PIN):**
  - Proteção por PIN para exibir a aba **Resumo da Loja** com indicadores financeiros (custo total em estoque, valor de venda, lucro potencial e distribuição por categoria).

---

## Tecnologias Utilizadas

- **React** (Hooks: `useState`, `useEffect`, `useMemo`)
- **Vite** (Build e servidor de desenvolvimento)
- **JavaScript (ES6+)** e **CSS3** responsivo
- **Fetch API** para integração com back-end **Java / Spring Boot**
- **Render** para hospedagem contínua (Static Site)

---

## Estrutura de Pastas

`minimercado-front/`
- `public/` — Arquivos estáticos públicos
- `src/config/lojaConfig.js` — Configurações da loja, API URL, localidades e regras de entrega
- `src/data/voltaRedonda.js` — Exportação da URL base e bairros atendidos
- `src/services/mercadoService.js` — Comunicação HTTP com a API e persistência local de clientes
- `src/utils/catalogo200.js` — Complementação do catálogo até 200 produtos
- `src/utils/produtoImagem.js` — Gerador dinâmico de imagens SVG Data URI por produto/categoria
- `src/App.jsx` — Componente principal (vitrine, sacola, cadastro e gestão)
- `src/main.jsx` — Ponto de entrada React
- `src/styles.css` — Estilização da interface

---

## Configuração e Execução Local

### Pré-requisitos
- **Node.js** (versão 18 ou superior)
- **npm**

### Passo a passo

1. Clone o repositório: `git clone [https://github.com/SergioRafa/minimercado-front.git](https://github.com/SergioRafa/minimercado-front.git)` e entre na pasta `minimercado-front`.
2. Instale as dependências com `npm install`.
3. (Opcional) Crie um arquivo `.env` com `VITE_API_URL=[https://mercado-guindane-cp-api.onrender.com](https://mercado-guindane-cp-api.onrender.com)` e `VITE_PIN_GESTAO=1234`.
4. Rode `npm run dev` para desenvolvimento ou `npm run build` para gerar o build de produção.

---

## Personalização Rápida (`lojaConfig.js`)

Para adaptar o sistema para outro estabelecimento comercial, basta editar o arquivo `src/config/lojaConfig.js`:

- `apiUrl`: URL base da API REST.
- `nome`, `subtitulo`, `cidade`, `uf`: Identidade da loja exibida no cabeçalho e nos comprovantes.
- `whatsappNumero` e `pinGestao`: Contato comercial e senha de acesso ao painel financeiro.
- `localidades`: Lista de bairros/regiões atendidos na entrega.
- `regrasEntrega`: Valores das faixas de frete, prazo máximo em horas e meta para brinde surpresa.

---

## Autor

Desenvolvido por **Sérgio de Oliveira Rafael** ([@SergioRafa](https://github.com/SergioRafa)).