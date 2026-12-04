/**
 * scripts/reviews-admin.js
 * Moderação de avaliações no painel administrativo.
 */

let isInitialized = false;
let isLoadingReviews = false;
const mutatingIds = new Set();

function showFlash(type, message) {
  const successEl = document.getElementById('flashSuccess');
  const errorEl = document.getElementById('flashError');
  const successText = document.getElementById('flashSuccessText');
  const errorText = document.getElementById('flashErrorText');

  if (successEl) successEl.classList.add('hidden');
  if (errorEl) errorEl.classList.add('hidden');

  if (type === 'success' && successEl && successText) {
    successText.textContent = message;
    successEl.classList.remove('hidden');
    successEl.classList.add('flex');
  } else if (type === 'error' && errorEl && errorText) {
    errorText.textContent = message;
    errorEl.classList.remove('hidden');
    errorEl.classList.add('flex');
  }
}

function buildRow(review) {
  const tr = document.createElement('tr');
  tr.className = 'border-b border-[#f2f2f2] hover:bg-[#fafafa]';

  // Mangá
  const tdProduct = document.createElement('td');
  tdProduct.className = 'px-4 py-3 font-semibold text-[#111]';
  const productName = review.product?.name || 'Mangá';
  tdProduct.textContent = review.product?.deletedAt ? `${productName} (excluído)` : productName;
  tr.appendChild(tdProduct);

  // Autor
  const tdAuthor = document.createElement('td');
  tdAuthor.className = 'px-4 py-3';
  const authorName = document.createElement('div');
  authorName.className = 'font-medium text-[#111]';
  authorName.textContent = review.user?.name || 'Usuário';
  const authorEmail = document.createElement('div');
  authorEmail.className = 'text-xs text-[#666]';
  authorEmail.textContent = review.user?.email || '';
  tdAuthor.appendChild(authorName);
  tdAuthor.appendChild(authorEmail);
  tr.appendChild(tdAuthor);

  // Nota
  const tdRating = document.createElement('td');
  tdRating.className = 'px-4 py-3 whitespace-nowrap text-amber-500 font-semibold';
  const safeRating = Math.max(0, Math.min(5, Math.round(Number(review.rating) || 0)));
  tdRating.textContent = `${'★'.repeat(safeRating)}${'☆'.repeat(5 - safeRating)} (${safeRating})`;
  tr.appendChild(tdRating);

  // Comentário
  const tdComment = document.createElement('td');
  tdComment.className = 'px-4 py-3 max-w-xs text-[#333] break-words';
  tdComment.textContent = review.comment || '—';
  tr.appendChild(tdComment);

  // Status
  const tdStatus = document.createElement('td');
  tdStatus.className = 'px-4 py-3 whitespace-nowrap';
  const statusBadge = document.createElement('span');
  if (review.isHidden) {
    statusBadge.className = 'px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200';
    statusBadge.textContent = 'Oculta';
  } else {
    statusBadge.className = 'px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200';
    statusBadge.textContent = 'Visível';
  }
  tdStatus.appendChild(statusBadge);
  tr.appendChild(tdStatus);

  // Ação
  const tdAction = document.createElement('td');
  tdAction.className = 'px-4 py-3 text-right whitespace-nowrap';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = review.isHidden
    ? 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50'
    : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer disabled:opacity-50';
  toggleBtn.textContent = review.isHidden ? 'Mostrar' : 'Ocultar';

  toggleBtn.addEventListener('click', async () => {
    if (mutatingIds.has(review.id)) return;
    mutatingIds.add(review.id);
    toggleBtn.disabled = true;

    const targetHidden = !review.isHidden;
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}/hidden`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hidden: targetHidden }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.message || 'Erro ao atualizar visibilidade.');
      }

      showFlash('success', targetHidden ? 'Avaliação ocultada com sucesso.' : 'Avaliação reexibida com sucesso.');
      await loadAdminReviews();
    } catch (err) {
      showFlash('error', err?.message || 'Erro ao atualizar visibilidade.');
    } finally {
      mutatingIds.delete(review.id);
      toggleBtn.disabled = false;
    }
  });

  tdAction.appendChild(toggleBtn);
  tr.appendChild(tdAction);

  return tr;
}

async function loadAdminReviews() {
  if (isLoadingReviews) return;
  isLoadingReviews = true;

  const tbody = document.getElementById('reviewsTableBody');
  const emptyState = document.getElementById('emptyReviewsState');
  const reloadBtn = document.getElementById('btnReloadReviews');

  if (reloadBtn) reloadBtn.disabled = true;

  try {
    const res = await fetch('/api/admin/reviews');
    if (res.status === 401 || res.status === 403) {
      window.location.href = '/pages/login/login.html';
      return;
    }
    if (!res.ok) throw new Error('Falha ao carregar avaliações');

    const data = await res.json();
    const reviews = Array.isArray(data?.reviews) ? data.reviews : [];

    if (tbody) tbody.textContent = '';

    if (reviews.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    if (tbody) {
      reviews.forEach((rev) => tbody.appendChild(buildRow(rev)));
    }
  } catch (err) {
    console.error(err);
    showFlash('error', 'Não foi possível carregar as avaliações.');
  } finally {
    isLoadingReviews = false;
    if (reloadBtn) reloadBtn.disabled = false;
  }
}

function initAdminReviews() {
  if (isInitialized) return;
  isInitialized = true;

  const reloadBtn = document.getElementById('btnReloadReviews');
  if (reloadBtn) {
    reloadBtn.addEventListener('click', () => {
      loadAdminReviews();
    });
  }

  loadAdminReviews();
}

document.addEventListener('DOMContentLoaded', initAdminReviews);
document.addEventListener('layoutReady', initAdminReviews);
