 Manga&Lamen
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
