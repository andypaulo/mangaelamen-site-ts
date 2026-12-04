/**
 * scripts/details.js
 * Roda em pages/details.html?id=123
 */
const productId = new URLSearchParams(location.search).get('id');

const productContent = document.getElementById('productContent');
const errorState = document.getElementById('errorState');

function resolveLocalImage(image) {
  if (!image) return '/images/sem-foto.jpg';
  return image.startsWith('http') ? image : '/images/' + image;
}

function formatLocalPrice(value) {
  return Number(value).toFixed(2).replace('.', ',');
}

async function loadProduct() {
  if (!productId) {
    errorState.classList.remove('hidden');
    return;
  }

  try {
    const response = await fetch(`/api/products/${productId}`);
    if (!response.ok) throw new Error('Produto não encontrado');
    
    const data = await response.json();

    // Tratativa de segurança: 
    // Se 'data.product' existir (novo formato), usa ele. 
    // Se não existir, assume que 'data' já é o próprio produto.
    const product = data.product || data;
    const relatedProducts = data.relatedProducts || [];

    // Se mesmo assim não houver nome, é porque os dados vieram incorretos
    if (!product || !product.name) {
      throw new Error('Dados do produto inválidos ou ausentes.');
    }

    document.getElementById('pageTitle').textContent = `${product.name} - Manga&Lamen`;

    const image = resolveLocalImage(product.image);
    document.getElementById('thumbnailImg').src = image;
    document.getElementById('thumbnailImg').alt = product.name;
    document.getElementById('mainImg').src = image;
    document.getElementById('mainImg').alt = product.name;

    document.getElementById('productName').textContent = product.name;
    document.getElementById('productPrice').textContent = `R$ ${formatLocalPrice(product.price)}`;
    document.getElementById('productDescription').textContent = product.description;
    document.getElementById('productFullDescription').textContent = product.description;
    document.getElementById('productStock').innerHTML =
      `<strong class="block text-white mb-1">Estoque disponível</strong>Quantidade: ${product.stock} unidade${product.stock !== 1 ? 's' : ''}`;

    document.getElementById('btnBuyNow').onclick = () => buyNow(product.id);
    document.getElementById('btnAddCart').onclick = () => addToCart(product.id);

    productContent.classList.remove('hidden');

    // Renderiza os relacionados caso existam
    if (relatedProducts.length > 0) {
      renderRelatedProducts(relatedProducts);
    } else if (product.categoryId) {
      // Se a API ainda não devolve os relacionados juntos, podemos chamar uma função fallback ou esconder a seção
      document.getElementById('relatedGrid').innerHTML = '<p class="text-[#aaa]">Nenhum produto relacionado no momento.</p>';
    }

    initReviewsSection(product.id);

  } catch (error) {
    console.error(error);
    errorState.classList.remove('hidden');
  }
}

function renderRelatedProducts(related) {
  if (!related || related.length === 0) return;

  const grid = document.getElementById('relatedGrid');
  grid.innerHTML = related
    .map(
      (item) => `
        <a href="/pages/details/details.html?id=${item.id}" class="no-underline text-inherit block">
          <div class="bg-[#202020] border border-[#2a2a2a] rounded-lg overflow-hidden text-white max-w-[320px] mx-auto hover:border-accentblue transition-colors">
            <img src="${resolveLocalImage(item.image)}" alt="${item.name}" class="w-full aspect-[2/3] object-cover h-[420px]" />
            <div class="p-2.5">
              <p class="text-[0.78rem] text-[#AAAAAA] mb-1 font-bold">${item.name}</p>
              <p class="text-[0.95rem] font-semibold text-[#28a745] m-0">R$ ${formatLocalPrice(item.price)}</p>
            </div>
          </div>
        </a>
      `
    )
    .join('');
}

async function buyNow(productId) {
  try {
    const response = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (response.ok) {
      window.location.href = '/pages/cart/cart.html';
    } else if (response.status === 401) {
      if (confirm('Você precisa estar logado para comprar. Deseja entrar na sua conta agora?')) {
        window.location.href = '/pages/login/login.html';
      }
    } else {
      const data = await response.json().catch(() => null);
      alert(data?.message || 'Erro ao iniciar processo de compra do produto.');
    }
  } catch (error) {
    console.error(error);
    alert('Erro de conexão com o servidor.');
  }
}

async function addToCart(productId) {
  try {
    const response = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (response.ok) {
      alert('Produto adicionado ao carrinho com sucesso!');
    } else if (response.status === 401) {
      if (confirm('Você precisa estar logado para adicionar produtos ao carrinho. Deseja entrar na sua conta agora?')) {
        window.location.href = '/pages/login/login.html';
      }
    } else {
      const data = await response.json().catch(() => null);
      alert(data?.message || 'Erro ao adicionar produto.');
    }
  } catch (error) {
    console.error(error);
    alert('Erro ao conectar com servidor.');
  }
}

loadProduct();

// ---------- Avaliações ----------
let reviewsInitializedForProduct = null;
let currentReviewsPage = 1;
let totalReviewsPages = 1;
let isLoadingReviews = false;
let isSubmittingReview = false;
let isDeletingReview = false;
let pendingDeleteReviewId = null;
let activeProductIdForReviews = null;

function formatReviewDate(isoString) {
  try {
    return new Date(isoString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function buildStarsDisplay(rating) {
  const safeRating = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  const span = document.createElement('span');
  span.className = 'text-amber-400 tracking-tight';
  span.setAttribute('aria-label', `${safeRating} de 5 estrelas`);
  span.textContent = '★'.repeat(safeRating) + '☆'.repeat(5 - safeRating);
  return span;
}

function renderReviewsSummary(average, total) {
  const summaryEl = document.getElementById('reviewsSummary');
  if (!summaryEl) return;
  summaryEl.textContent = '';

  if (!total) {
    const emptyText = document.createElement('span');
    emptyText.textContent = 'Sem avaliações ainda';
    summaryEl.appendChild(emptyText);
    return;
  }

  summaryEl.appendChild(buildStarsDisplay(average));

  const scoreEl = document.createElement('span');
  scoreEl.className = 'font-semibold text-white';
  scoreEl.textContent = Number(average).toFixed(1).replace('.', ',');
  summaryEl.appendChild(scoreEl);

  const countEl = document.createElement('span');
  countEl.className = 'text-[#AAAAAA]';
  countEl.textContent = `(${total} ${total === 1 ? 'avaliação' : 'avaliações'})`;
  summaryEl.appendChild(countEl);
}

function buildReviewCard(review) {
  const card = document.createElement('article');
  card.className = 'bg-[#202020] border border-[#2a2a2a] rounded-xl p-4 flex flex-col gap-2';

  const header = document.createElement('div');
  header.className = 'flex items-center justify-between gap-2 flex-wrap';

  const left = document.createElement('div');
  left.className = 'flex items-center gap-2';
  left.appendChild(buildStarsDisplay(review.rating));

  const authorEl = document.createElement('span');
  authorEl.className = 'text-sm font-semibold text-white';
  authorEl.textContent = review.authorFirstName || 'Cliente';
  left.appendChild(authorEl);

  const dateEl = document.createElement('span');
  dateEl.className = 'text-xs text-[#888]';
  dateEl.textContent = formatReviewDate(review.createdAt);

  header.appendChild(left);
  header.appendChild(dateEl);
  card.appendChild(header);

  if (review.comment) {
    const commentEl = document.createElement('p');
    commentEl.className = 'text-sm text-[#CCCCCC] whitespace-pre-wrap break-words m-0';
    commentEl.textContent = review.comment;
    card.appendChild(commentEl);
  }

  return card;
}

function buildReviewForm({ initialRating = 0, initialComment = '', submitLabel, onSubmit, onCancel = null }) {
  const form = document.createElement('form');
  form.className = 'bg-[#202020] border border-[#2f2f2f] rounded-xl p-5 flex flex-col gap-4 max-w-2xl';
  form.noValidate = true;

  const errorBox = document.createElement('div');
  errorBox.setAttribute('role', 'alert');
  errorBox.className = 'hidden text-xs font-semibold text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-3 py-2';
  form.appendChild(errorBox);

  const ratingLabel = document.createElement('span');
  ratingLabel.className = 'text-xs font-semibold uppercase tracking-wider text-[#AAAAAA]';
  ratingLabel.textContent = 'Sua nota *';
  form.appendChild(ratingLabel);

  const radioGroup = document.createElement('div');
  radioGroup.setAttribute('role', 'radiogroup');
  radioGroup.setAttribute('aria-label', 'Nota de 1 a 5 estrelas');
  radioGroup.className = 'flex items-center gap-2';

  let selectedRating = Number(initialRating) || 0;
  const starLabels = [];

  function syncStarVisuals() {
    starLabels.forEach(({ value, labelEl }) => {
      if (value <= selectedRating) {
        labelEl.className = 'text-2xl cursor-pointer select-none text-amber-400 focus-within:ring-2 focus-within:ring-accentblue rounded';
      } else {
        labelEl.className = 'text-2xl cursor-pointer select-none text-[#555] hover:text-amber-300 focus-within:ring-2 focus-within:ring-accentblue rounded';
      }
    });
  }

  for (let i = 1; i <= 5; i += 1) {
    const labelEl = document.createElement('label');
    labelEl.className = 'text-2xl cursor-pointer select-none text-[#555] rounded';
    labelEl.title = `${i} ${i === 1 ? 'estrela' : 'estrelas'}`;

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'reviewRating';
    input.value = String(i);
    input.checked = i === selectedRating;
    input.setAttribute('aria-label', `${i} ${i === 1 ? 'estrela' : 'estrelas'}`);
    input.className = 'sr-only';

    input.addEventListener('change', () => {
      selectedRating = i;
      syncStarVisuals();
    });

    const starSpan = document.createElement('span');
    starSpan.setAttribute('aria-hidden', 'true');
    starSpan.textContent = '★';

    labelEl.appendChild(input);
    labelEl.appendChild(starSpan);
    radioGroup.appendChild(labelEl);
    starLabels.push({ value: i, labelEl });
  }
  syncStarVisuals();
  form.appendChild(radioGroup);

  const commentWrapper = document.createElement('div');
  commentWrapper.className = 'flex flex-col gap-1.5';

  const commentLabel = document.createElement('label');
  commentLabel.className = 'text-xs font-semibold uppercase tracking-wider text-[#AAAAAA]';
  commentLabel.textContent = 'Comentário (opcional)';
  const textareaId = `reviewComment-${Math.random().toString(36).slice(2, 8)}`;
  commentLabel.setAttribute('for', textareaId);

  const textarea = document.createElement('textarea');
  textarea.id = textareaId;
  textarea.rows = 3;
  textarea.maxLength = 1000;
  textarea.placeholder = 'Conte o que achou deste volume...';
  textarea.value = initialComment || '';
  textarea.className = 'w-full rounded-lg bg-[#141414] border border-[#333] px-3 py-2 text-sm text-white placeholder-[#666] focus:outline-none focus:border-accentblue';

  const counterEl = document.createElement('div');
  counterEl.className = 'text-xs text-[#888] text-right';
  const updateCounter = () => {
    counterEl.textContent = `${textarea.value.length}/1000`;
  };
  updateCounter();
  textarea.addEventListener('input', updateCounter);

  commentWrapper.appendChild(commentLabel);
  commentWrapper.appendChild(textarea);
  commentWrapper.appendChild(counterEl);
  form.appendChild(commentWrapper);

  const actions = document.createElement('div');
  actions.className = 'flex items-center gap-2';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'px-5 py-2.5 rounded-lg bg-accentblue hover:bg-[#0090e0] disabled:opacity-50 disabled:cursor-not-allowed text-black text-sm font-semibold cursor-pointer';
  submitBtn.textContent = submitLabel;
  actions.appendChild(submitBtn);

  if (onCancel) {
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'px-4 py-2.5 rounded-lg bg-[#2a2a2a] hover:bg-[#333] text-white text-sm font-semibold cursor-pointer';
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.addEventListener('click', onCancel);
    actions.appendChild(cancelBtn);
  }

  form.appendChild(actions);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmittingReview) return;

    errorBox.classList.add('hidden');
    errorBox.textContent = '';

    if (selectedRating < 1 || selectedRating > 5) {
      errorBox.textContent = 'Selecione uma nota de 1 a 5 estrelas.';
      errorBox.classList.remove('hidden');
      return;
    }

    isSubmittingReview = true;
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Salvando...';

    try {
      await onSubmit({ rating: selectedRating, comment: textarea.value });
    } catch (err) {
      errorBox.textContent = err?.message || 'Erro ao salvar avaliação.';
      errorBox.classList.remove('hidden');
    } finally {
      isSubmittingReview = false;
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  return form;
}

function openDeleteReviewModal(reviewId) {
  pendingDeleteReviewId = reviewId;
  const modal = document.getElementById('deleteReviewModal');
  const errEl = document.getElementById('deleteReviewModalError');
  if (errEl) {
    errEl.classList.add('hidden');
    errEl.textContent = '';
  }
  if (modal) modal.classList.remove('hidden');
}

function closeDeleteReviewModal() {
  pendingDeleteReviewId = null;
  const modal = document.getElementById('deleteReviewModal');
  if (modal) modal.classList.add('hidden');
}

function renderMyReviewArea(productId, data) {
  const container = document.getElementById('myReviewArea');
  if (!container) return;
  container.textContent = '';

  if (data?.unauthenticated) {
    const box = document.createElement('div');
    box.className = 'bg-[#202020] border border-[#2a2a2a] rounded-xl p-4 text-sm text-[#AAAAAA] flex items-center justify-between gap-3 flex-wrap';
    const text = document.createElement('span');
    text.textContent = 'Entre na sua conta para avaliar este mangá.';
    const link = document.createElement('a');
    link.href = '/pages/login/login.html';
    link.className = 'px-4 py-2 rounded-lg bg-accentblue text-black font-semibold text-xs no-underline hover:bg-[#0090e0]';
    link.textContent = 'Entrar';
    box.appendChild(text);
    box.appendChild(link);
    container.appendChild(box);
    return;
  }

  if (data?.review) {
    const myReview = data.review;
    const card = document.createElement('div');
    card.className = 'bg-[#202020] border border-accentblue/40 rounded-xl p-5 flex flex-col gap-3 max-w-2xl';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between gap-2 flex-wrap';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'flex items-center gap-2 flex-wrap';

    const badge = document.createElement('span');
    badge.className = 'text-xs font-semibold uppercase tracking-wider text-accentblue';
    badge.textContent = 'Sua avaliação';
    titleGroup.appendChild(badge);
    titleGroup.appendChild(buildStarsDisplay(myReview.rating));

    if (myReview.isHidden) {
      const hiddenBadge = document.createElement('span');
      hiddenBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#2f2f2f] text-[#AAAAAA]';
      hiddenBadge.textContent = 'Oculta pela moderação';
      titleGroup.appendChild(hiddenBadge);
    }

    const actions = document.createElement('div');
    actions.className = 'flex items-center gap-2';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#333] text-xs font-semibold text-white cursor-pointer';
    editBtn.textContent = 'Editar';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 text-xs font-semibold text-red-300 cursor-pointer';
    deleteBtn.textContent = 'Excluir';

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    top.appendChild(titleGroup);
    top.appendChild(actions);
    card.appendChild(top);

    if (myReview.comment) {
      const commentEl = document.createElement('p');
      commentEl.className = 'text-sm text-[#DDDDDD] whitespace-pre-wrap break-words m-0';
      commentEl.textContent = myReview.comment;
      card.appendChild(commentEl);
    }

    editBtn.addEventListener('click', () => {
      container.textContent = '';
      const editForm = buildReviewForm({
        initialRating: myReview.rating,
        initialComment: myReview.comment || '',
        submitLabel: 'Salvar alterações',
        onCancel: () => renderMyReviewArea(productId, data),
        onSubmit: async ({ rating, comment }) => {
          const res = await fetch(`/api/reviews/${myReview.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating, comment }),
          });
          const payload = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(payload?.message || 'Erro ao atualizar avaliação.');
          }
          await refreshReviews(productId);
        },
      });
      container.appendChild(editForm);
    });

    deleteBtn.addEventListener('click', () => {
      openDeleteReviewModal(myReview.id);
    });

    container.appendChild(card);
    return;
  }

  if (data?.canReview) {
    const heading = document.createElement('h3');
    heading.className = 'text-sm font-semibold text-white mb-2';
    heading.textContent = 'Avaliar este mangá';
    container.appendChild(heading);

    const form = buildReviewForm({
      submitLabel: 'Enviar avaliação',
      onSubmit: async ({ rating, comment }) => {
        const res = await fetch(`/api/products/${productId}/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating, comment }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.message || 'Erro ao enviar avaliação.');
        }
        await refreshReviews(productId);
      },
    });
    container.appendChild(form);
    return;
  }

  const infoBox = document.createElement('div');
  infoBox.className = 'bg-[#202020] border border-[#2a2a2a] rounded-xl p-4 text-sm text-[#AAAAAA]';
  infoBox.textContent = 'Disponível depois que você receber o produto';
  container.appendChild(infoBox);
}

async function loadMyReviewState(productId) {
  try {
    const res = await fetch(`/api/storefront/products/${productId}/my-review`);
    if (res.status === 401) {
      renderMyReviewArea(productId, { unauthenticated: true });
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    renderMyReviewArea(productId, data);
  } catch (err) {
    console.error('Erro ao carregar elegibilidade de avaliação:', err);
  }
}

async function loadPublicReviews(productId, page = 1, append = false) {
  if (isLoadingReviews) return;
  isLoadingReviews = true;

  const statusEl = document.getElementById('reviewsStatus');
  const listEl = document.getElementById('reviewsList');
  const paginationEl = document.getElementById('reviewsPagination');
  const btnMore = document.getElementById('btnLoadMoreReviews');

  if (!append && statusEl) {
    statusEl.textContent = 'Carregando avaliações...';
    if (listEl) listEl.textContent = '';
  }
  if (btnMore) btnMore.disabled = true;

  try {
    const res = await fetch(`/api/storefront/products/${productId}/reviews?page=${page}`);
    if (!res.ok) throw new Error('Falha ao carregar avaliações');
    const data = await res.json();

    renderReviewsSummary(data.average, data.total);

    currentReviewsPage = data.pagination.currentPage;
    totalReviewsPages = data.pagination.totalPages;

    if (!append && listEl) listEl.textContent = '';

    if (data.items.length === 0 && !append) {
      if (statusEl) statusEl.textContent = 'Nenhuma avaliação ainda.';
    } else {
      if (statusEl) statusEl.textContent = '';
      if (listEl) {
        data.items.forEach((item) => listEl.appendChild(buildReviewCard(item)));
      }
    }

    if (paginationEl) {
      if (currentReviewsPage < totalReviewsPages) {
        paginationEl.classList.remove('hidden');
      } else {
        paginationEl.classList.add('hidden');
      }
    }
  } catch (err) {
    console.error(err);
    if (statusEl) statusEl.textContent = 'Não foi possível carregar as avaliações.';
  } finally {
    isLoadingReviews = false;
    if (btnMore) btnMore.disabled = false;
  }
}

async function refreshReviews(productId) {
  await Promise.all([
    loadPublicReviews(productId, 1, false),
    loadMyReviewState(productId),
  ]);
}

function initReviewsSection(productId) {
  if (reviewsInitializedForProduct === productId) return;
  reviewsInitializedForProduct = productId;
  activeProductIdForReviews = productId;

  const btnMore = document.getElementById('btnLoadMoreReviews');
  if (btnMore) {
    btnMore.addEventListener('click', () => {
      if (currentReviewsPage < totalReviewsPages) {
        loadPublicReviews(productId, currentReviewsPage + 1, true);
      }
    });
  }

  const btnCancelDelete = document.getElementById('btnCancelDeleteReview');
  if (btnCancelDelete) {
    btnCancelDelete.addEventListener('click', closeDeleteReviewModal);
  }

  const btnConfirmDelete = document.getElementById('btnConfirmDeleteReview');
  if (btnConfirmDelete) {
    btnConfirmDelete.addEventListener('click', async () => {
      if (!pendingDeleteReviewId || isDeletingReview) return;
      isDeletingReview = true;
      btnConfirmDelete.disabled = true;
      const errEl = document.getElementById('deleteReviewModalError');
      if (errEl) {
        errEl.classList.add('hidden');
        errEl.textContent = '';
      }

      try {
        const res = await fetch(`/api/reviews/${pendingDeleteReviewId}`, {
          method: 'DELETE',
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.message || 'Erro ao excluir avaliação.');
        }
        closeDeleteReviewModal();
        await refreshReviews(activeProductIdForReviews);
      } catch (err) {
        if (errEl) {
          errEl.textContent = err?.message || 'Erro ao excluir avaliação.';
          errEl.classList.remove('hidden');
        }
      } finally {
        isDeletingReview = false;
        btnConfirmDelete.disabled = false;
      }
    });
  }

  refreshReviews(productId);
}