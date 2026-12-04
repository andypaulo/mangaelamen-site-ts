/**
 * profile-reviews.js
 * Gerencia a seção "Minhas avaliações" na página de perfil.
 */

let isReviewsInitialized = false;
let isLoadingReviews = false;
let isSavingReview = false;
let isDeletingReview = false;
let pendingDeleteId = null;

function formatReviewDate(isoString) {
  if (!isoString) return '';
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

function showFeedback(message, type = 'success') {
  const el = document.getElementById('profileReviewsFeedback');
  if (!el) return;
  el.textContent = message;
  el.className = type === 'error'
    ? 'p-3.5 rounded-xl text-xs font-semibold border bg-red-50 border-red-200 text-red-800'
    : 'p-3.5 rounded-xl text-xs font-semibold border bg-green-50 border-green-200 text-green-800';
}

function clearFeedback() {
  const el = document.getElementById('profileReviewsFeedback');
  if (!el) return;
  el.classList.add('hidden');
  el.textContent = '';
}

function buildStarsDisplay(rating) {
  const safe = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  const span = document.createElement('span');
  span.className = 'text-amber-500 text-sm tracking-tight';
  span.setAttribute('aria-label', `${safe} de 5 estrelas`);
  span.textContent = '★'.repeat(safe) + '☆'.repeat(5 - safe);
  return span;
}

function buildEditForm(review, onCancel, onSaved) {
  const form = document.createElement('form');
  form.className = 'mt-3 pt-3 border-t border-[#ece8e1] flex flex-col gap-3';
  form.noValidate = true;

  const errorBox = document.createElement('div');
  errorBox.setAttribute('role', 'alert');
  errorBox.className = 'hidden p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700';
  form.appendChild(errorBox);

  const radioGroup = document.createElement('div');
  radioGroup.setAttribute('role', 'radiogroup');
  radioGroup.setAttribute('aria-label', 'Nota de 1 a 5 estrelas');
  radioGroup.className = 'flex items-center gap-1.5';

  let selectedRating = Number(review.rating) || 0;
  const labels = [];

  function syncStars() {
    labels.forEach(({ value, labelEl }) => {
      labelEl.className = value <= selectedRating
        ? 'text-xl cursor-pointer select-none text-amber-500'
        : 'text-xl cursor-pointer select-none text-[#d4cfc7] hover:text-amber-400';
    });
  }

  for (let i = 1; i <= 5; i += 1) {
    const labelEl = document.createElement('label');
    labelEl.className = 'text-xl cursor-pointer select-none';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `editRating-${review.id}`;
    input.value = String(i);
    input.checked = i === selectedRating;
    input.setAttribute('aria-label', `${i} ${i === 1 ? 'estrela' : 'estrelas'}`);
    input.className = 'sr-only';

    input.addEventListener('change', () => {
      selectedRating = i;
      syncStars();
    });

    const star = document.createElement('span');
    star.setAttribute('aria-hidden', 'true');
    star.textContent = '★';

    labelEl.appendChild(input);
    labelEl.appendChild(star);
    radioGroup.appendChild(labelEl);
    labels.push({ value: i, labelEl });
  }
  syncStars();
  form.appendChild(radioGroup);

  const textarea = document.createElement('textarea');
  textarea.rows = 3;
  textarea.maxLength = 1000;
  textarea.value = review.comment || '';
  textarea.placeholder = 'Comentário opcional...';
  textarea.className = 'w-full px-3 py-2 rounded-xl border border-[#d4cfc7] bg-white text-sm text-[#111215] focus:border-brandpink outline-none';
  form.appendChild(textarea);

  const counter = document.createElement('div');
  counter.className = 'text-[11px] text-[#7c7a84] text-right';
  const updateCounter = () => {
    counter.textContent = `${textarea.value.length}/1000`;
  };
  updateCounter();
  textarea.addEventListener('input', updateCounter);
  form.appendChild(counter);

  const actions = document.createElement('div');
  actions.className = 'flex items-center gap-2';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'px-4 py-2 rounded-xl bg-[#111215] hover:bg-black disabled:opacity-50 text-white text-xs font-semibold cursor-pointer';
  saveBtn.textContent = 'Salvar';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'px-4 py-2 rounded-xl border border-[#d4cfc7] text-xs font-semibold text-[#111215] hover:bg-[#f4f1eb] cursor-pointer';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.addEventListener('click', onCancel);

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);
  form.appendChild(actions);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSavingReview) return;

    errorBox.classList.add('hidden');
    errorBox.textContent = '';

    if (selectedRating < 1 || selectedRating > 5) {
      errorBox.textContent = 'Selecione uma nota de 1 a 5 estrelas.';
      errorBox.classList.remove('hidden');
      return;
    }

    isSavingReview = true;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Salvando...';

    try {
      const res = await fetch(`/api/reviews/${review.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: selectedRating,
          comment: textarea.value,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.message || 'Erro ao atualizar avaliação.');
      }
      showFeedback('Avaliação atualizada com sucesso.');
      await onSaved();
    } catch (err) {
      errorBox.textContent = err?.message || 'Erro ao atualizar avaliação.';
      errorBox.classList.remove('hidden');
    } finally {
      isSavingReview = false;
      saveBtn.disabled = false;
      saveBtn.textContent = 'Salvar';
    }
  });

  return form;
}

function buildReviewItem(review) {
  const card = document.createElement('article');
  card.className = 'p-4 sm:p-5 rounded-2xl border border-[#e8e4de] bg-[#fbf9f5] flex flex-col gap-2';

  const top = document.createElement('div');
  top.className = 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'flex items-center gap-2 flex-wrap';

  const productName = review.product?.name || 'Mangá';
  if (review.product && !review.product.deletedAt) {
    const link = document.createElement('a');
    link.href = `/pages/details/details.html?id=${review.productId}#reviews`;
    link.className = 'font-poppins font-bold text-sm text-[#111215] hover:text-brandpink no-underline';
    link.textContent = productName;
    titleGroup.appendChild(link);
  } else {
    const titleSpan = document.createElement('span');
    titleSpan.className = 'font-poppins font-bold text-sm text-[#111215]';
    titleSpan.textContent = productName;
    titleGroup.appendChild(titleSpan);
  }

  titleGroup.appendChild(buildStarsDisplay(review.rating));

  const dateSpan = document.createElement('span');
  dateSpan.className = 'text-xs text-[#7c7a84]';
  dateSpan.textContent = formatReviewDate(review.createdAt);
  titleGroup.appendChild(dateSpan);

  if (review.isHidden) {
    const hiddenBadge = document.createElement('span');
    hiddenBadge.className = 'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eee] text-[#555]';
    hiddenBadge.textContent = 'Oculta pela moderação';
    titleGroup.appendChild(hiddenBadge);
  }

  const actions = document.createElement('div');
  actions.className = 'flex items-center gap-2 shrink-0';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'px-3 py-1.5 rounded-lg border border-[#d4cfc7] bg-white hover:bg-[#f4f1eb] text-xs font-semibold text-[#111215] cursor-pointer';
  editBtn.textContent = 'Editar';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 cursor-pointer';
  deleteBtn.textContent = 'Excluir';

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  top.appendChild(titleGroup);
  top.appendChild(actions);
  card.appendChild(top);

  if (review.comment) {
    const commentEl = document.createElement('p');
    commentEl.className = 'text-sm text-[#3c3b42] whitespace-pre-wrap break-words m-0';
    commentEl.textContent = review.comment;
    card.appendChild(commentEl);
  }

  let activeEditForm = null;
  editBtn.addEventListener('click', () => {
    if (activeEditForm) return;
    activeEditForm = buildEditForm(
      review,
      () => {
        if (activeEditForm) {
          activeEditForm.remove();
          activeEditForm = null;
        }
      },
      async () => {
        activeEditForm = null;
        await loadProfileReviews();
      }
    );
    card.appendChild(activeEditForm);
  });

  deleteBtn.addEventListener('click', () => {
    pendingDeleteId = review.id;
    const errEl = document.getElementById('deleteProfileReviewError');
    if (errEl) {
      errEl.classList.add('hidden');
      errEl.textContent = '';
    }
    const modal = document.getElementById('deleteProfileReviewModal');
    if (modal) modal.classList.remove('hidden');
  });

  return card;
}

async function loadProfileReviews() {
  if (isLoadingReviews) return;
  isLoadingReviews = true;

  const loadingEl = document.getElementById('profileReviewsLoadingState');
  const errorEl = document.getElementById('profileReviewsErrorState');
  const emptyEl = document.getElementById('profileReviewsEmptyState');
  const listEl = document.getElementById('profileReviewsList');

  if (loadingEl) loadingEl.classList.remove('hidden');
  if (errorEl) errorEl.classList.add('hidden');
  if (emptyEl) emptyEl.classList.add('hidden');
  if (listEl) {
    listEl.classList.add('hidden');
    listEl.textContent = '';
  }

  try {
    const res = await fetch('/api/profile/reviews');
    if (!res.ok) throw new Error('Falha ao carregar avaliações');
    const data = await res.json();
    const reviews = Array.isArray(data?.reviews) ? data.reviews : [];

    if (loadingEl) loadingEl.classList.add('hidden');

    if (reviews.length === 0) {
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    if (listEl) {
      reviews.forEach((rev) => listEl.appendChild(buildReviewItem(rev)));
      listEl.classList.remove('hidden');
    }
  } catch (err) {
    console.error(err);
    if (loadingEl) loadingEl.classList.add('hidden');
    if (errorEl) errorEl.classList.remove('hidden');
  } finally {
    isLoadingReviews = false;
  }
}

export async function initReviewsSection() {
  if (isReviewsInitialized) return;
  isReviewsInitialized = true;

  const retryBtn = document.getElementById('btnRetryProfileReviews');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      clearFeedback();
      loadProfileReviews();
    });
  }

  const cancelDeleteBtn = document.getElementById('btnCancelDeleteProfileReview');
  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', () => {
      pendingDeleteId = null;
      const modal = document.getElementById('deleteProfileReviewModal');
      if (modal) modal.classList.add('hidden');
    });
  }

  const confirmDeleteBtn = document.getElementById('btnConfirmDeleteProfileReview');
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      if (!pendingDeleteId || isDeletingReview) return;
      isDeletingReview = true;
      confirmDeleteBtn.disabled = true;

      const errEl = document.getElementById('deleteProfileReviewError');
      if (errEl) {
        errEl.classList.add('hidden');
        errEl.textContent = '';
      }

      try {
        const res = await fetch(`/api/reviews/${pendingDeleteId}`, {
          method: 'DELETE',
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.message || 'Erro ao excluir avaliação.');
        }

        pendingDeleteId = null;
        const modal = document.getElementById('deleteProfileReviewModal');
        if (modal) modal.classList.add('hidden');
        showFeedback('Avaliação excluída com sucesso.');
        await loadProfileReviews();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err?.message || 'Erro ao excluir avaliação.';
          errEl.classList.remove('hidden');
        }
      } finally {
        isDeletingReview = false;
        confirmDeleteBtn.disabled = false;
      }
    });
  }

  await loadProfileReviews();
}
