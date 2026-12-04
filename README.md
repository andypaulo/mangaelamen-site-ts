# Manga&Lamen

Plataforma de e-commerce especializada em mangás, construída com **Node.js**, **Fastify**, **Prisma (SQLite)**, **TypeScript**, **Vite** e **Tailwind CSS**.

---

## Funcionalidades

### Loja e Catálogo
- **Homepage e Vitrine (`/pages/vitrine/index.html`)**: listagem paginada, busca por título, filtro por categoria/preço, ordenação, *Quick View* e exibição de média e total de avaliações por volume.
- **Detalhes do Mangá (`/pages/details/details.html`)**:
  - Galeria de imagens acessível (capa principal + até 4 imagens extras, navegação por clique e teclado).
  - Ficha técnica (*Detalhes do produto*): autor, editora, série, volume, ano de publicação, número de páginas, idioma, ISBN e gêneros.
  - Produtos relacionados ordenados por **mesma série → mesmo autor → mesma categoria** (até 4 itens ativos).
  - Compra direta e adição ao carrinho.

### Autenticação e Perfil
- Cadastro e login com normalização de e-mail (`trim().toLowerCase()`) e hash de senha com `bcrypt` (`genSalt(10)`).
- Sessão via **JWT armazenado em cookie `httpOnly` assinado**, com suporte a invalidação global de sessões via `tokenVersion` ao alterar a senha.
- **Meu Perfil (`/pages/profile/profile.html`)**: resumo de atividades, edição de dados pessoais, troca de senha, gerenciamento de até 5 endereços de entrega e seção **Minhas avaliações**.

### Carrinho, Checkout e Pedidos
- Carrinho persistido no banco de dados com trava de concorrência por item durante mutações.
- Checkout com validação de estoque e endereço de entrega obrigatório (gravando *snapshot* do endereço no pedido).
- **Minhas Compras (`/pages/orders/orders.html`)**: histórico de pedidos, linha do tempo de entrega (`CONFIRMED` → `PREPARING` → `SHIPPED` → `DELIVERED`) e atalho **Avaliar** para itens entregues.

### Avaliações de Mangás
- Avaliação de 1 a 5 estrelas com comentário opcional (até 1.000 caracteres), restrita a usuários com pedido **`DELIVERED`** do produto (1 avaliação por usuário/mangá).
- Edição e exclusão pelo próprio autor (inclusive no perfil).
- Moderação pelo administrador (ocultar/reexibir avaliações sem removê-las do banco).

### Painel Administrativo (`/pages/admin/admin.html`)
- Acesso protegido no servidor (`preHandler` para `/pages/admin*`) e nas rotas `/api/admin/*` (`authenticate` + `requireAdmin`).
- Cadastro, edição (incluindo ficha técnica e imagens extras) e exclusão lógica (*soft delete*) de produtos e categorias.
- Gerenciamento de pedidos (`/pages/admin/orders.html`) com avanço de status de entrega e exibição do endereço de entrega.
- Moderação de avaliações (`/pages/admin/reviews.html`).

---

## Stack Tecnológica

| Camada | Tecnologias |
|---|---|
| **Backend** | Node.js, TypeScript, Fastify 5, `@fastify/jwt`, `@fastify/cookie`, `@fastify/static`, `bcrypt` |
| **Banco de Dados** | SQLite via Prisma ORM 7 (`@prisma/client` + `@prisma/adapter-libsql`) |
| **Frontend** | HTML5, JavaScript ES6 modular, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`) |

---

## Estrutura do Projeto

```text
├── prisma/
│   ├── migrations/          # Histórico de migrations SQLite
│   ├── schema.prisma        # Modelos (User, Category, Product, ProductImage, Cart, Order, Address, Review)
│   └── seed.ts              # Carga de demonstração idempotente
├── src/
│   ├── backend/
│   │   ├── config/          # Instância do Prisma com extensão de soft delete para Product
│   │   ├── controllers/     # Regras de negócio e validação
│   │   ├── middlewares/     # authenticate e requireAdmin
│   │   ├── routes/          # Definição das rotas /api/*
│   │   ├── types/           # Tipagens Fastify/JWT
│   │   ├── utils/           # AppError e helpers compartilhados
│   │   └── server.ts        # Ponto de entrada do servidor Fastify
│   └── frontend/
│       ├── assets/          # Recursos estáticos
│       ├── components/      # Header, nav, footer e componentes compartilhados
│       ├── css/             # Estilos Tailwind
│       ├── pages/           # Páginas HTML (homepage, vitrine, details, cart, orders, profile, login, admin)
│       ├── public/images/   # Capas dos mangás e placeholder sem-foto.svg (servidos em /images/)
│       └── scripts/         # Módulos JS de cada página
├── prisma.config.ts         # Configuração de schema, datasource e seed do Prisma 7
├── vite.config.js           # Proxy /api -> :3000 e inputs do build multi-página
├── tsconfig.json            # Configuração TypeScript do backend
└── package.json
```

---

## Pré-requisitos

- **Node.js** 20+ (recomendado 22+)
- **npm**

---

## Instalação e Configuração

1. **Instale as dependências:**
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente:**
   Crie um arquivo `.env` na raiz com base no `.env.example`:
   ```env
   DATABASE_URL="file:./prisma/database.db"
   JWT_SECRET="seu-jwt-secret-aqui"
   COOKIE_SECRET="seu-cookie-secret-aqui"
   PORT=3000
   NODE_ENV="development"
   ```

3. **Aplique as migrations e gere o Prisma Client:**
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

4. **Popule o banco de desenvolvimento (opcional, recomendado para demonstração):**
   ```bash
   npm run seed
   ```
   Ou para resetar o banco do zero e repopular:
   ```bash
   npx prisma migrate reset --force
   npx prisma db seed
   ```
   > O seed é bloqueado automaticamente quando `NODE_ENV=production` e é idempotente (não duplica usuários, categorias nem mangás ao rodar novamente).

---

## Contas de Demonstração (Seed)

| Perfil | E-mail | Senha | Observação |
|---|---|---|---|
| **Cliente** | `cliente@teste.com` | `cliente123` | Já possui 1 endereço padrão cadastrado para checkout |
| **Administrador** | `admin@teste.com` | `admin123` | Acesso completo ao painel `/pages/admin/admin.html` |

O seed também cria **8 categorias** e **60 mangás** (15 séries × 4 volumes), baixando capas disponíveis pela Open Library para `src/frontend/public/images/` e utilizando `sem-foto.svg` nos volumes sem capa disponível.

---

## Executando em Desenvolvimento

Abra dois terminais na raiz do projeto:

- **Backend (Fastify na porta `3000`):**
  ```bash
  npm run dev:back
  ```
- **Frontend (Vite na porta `5173`, com proxy `/api` → `http://localhost:3000`):**
  ```bash
  npm run dev:front
  ```

Acesse no navegador: `http://localhost:5173/pages/homepage/index.html` (ou `/pages/vitrine/index.html`).

---

## Scripts Disponíveis (`package.json`)

| Comando | Descrição |
|---|---|
| `npm run dev:back` | Inicia o servidor Fastify com `tsx watch` |
| `npm run dev:front` | Inicia o servidor de desenvolvimento Vite |
| `npm run build:back` | Compila o backend TypeScript para `dist/` |
| `npm run build:front` | Verifica tipos do front e gera o bundle em `src/dist-front/` |
| `npm start` | Executa o backend compilado (`dist/backend/server.js`) |
| `npm run db:migrate` | Executa `prisma migrate dev` |
| `npm run seed` | Executa o script de seed (`tsx prisma/seed.ts`) |
| `npm run preview` | Pré-visualiza o build de produção do Vite |

---

## Principais Endpoints da API

- **Health**: `GET /api/health`
- **Autenticação**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Vitrine & Detalhes**: `GET /api/storefront/products`, `GET /api/storefront/products/:id`, `GET /api/storefront/suggestions`
- **Produtos & Categorias**: `GET /api/products`, `GET /api/products/:id`, `POST/PUT/DELETE /api/products` (Admin), `GET/POST/PUT/DELETE /api/categories`
- **Carrinho & Pedidos**: `GET /api/cart`, `POST /api/cart/add`, `PUT/PATCH/DELETE /api/cart/items/:id`, `POST /api/cart/checkout`, `GET /api/orders`, `GET /api/orders/:id`
- **Perfil & Endereços**: `GET/PATCH /api/profile`, `PATCH /api/profile/password`, `GET /api/profile/summary`, `GET/POST /api/profile/addresses`, `PATCH/DELETE /api/profile/addresses/:id`, `PATCH /api/profile/addresses/:id/default`, `GET /api/profile/reviews`
- **Avaliações**: `GET /api/storefront/products/:id/reviews`, `GET /api/storefront/products/:id/my-review`, `POST /api/products/:id/reviews`, `PATCH/DELETE /api/reviews/:id`
- **Admin**: `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`, `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id/hidden`
