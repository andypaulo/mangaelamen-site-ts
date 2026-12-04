/**
 * scripts/admin-form.js
 * Usado tanto em pages/admin-create.html quanto em pages/admin-edit.html?id=123.
 * O modo é detectado pela presença do parâmetro "id" na URL.
 */
const idProduto = new URLSearchParams(location.search).get('id');
const modoEdicao = Boolean(idProduto);

const form = document.getElementById('formProduto');
const tituloForm = document.getElementById('tituloForm');
const btnSubmit = document.getElementById('btnSubmit');
const formErro = document.getElementById('formErro');
const categorySelect = document.getElementById('categoryId');
const imagemInput = document.getElementById('image');
const previewImagem = document.getElementById('previewImagem');

const extraImageInput = document.getElementById('extraImageInput');
const btnAddExtraImage = document.getElementById('btnAddExtraImage');
const extraImagesList = document.getElementById('extraImagesList');
const extraImagesCount = document.getElementById('extraImagesCount');

const DETAIL_FIELD_IDS = [
  'author',
  'publisher',
  'seriesName',
  'volume',
  'publicationYear',
  'pageCount',
  'language',
  'isbn',
  'genres',
  'extraImages',
];

let extraImages = [];

function clearFieldErrors() {
  DETAIL_FIELD_IDS.forEach((field) => {
    const el = document.getElementById(`err_${field}`);
    if (el) {
      el.classList.add('hidden');
      el.textContent = '';
    }
  });
}

function showFieldErrors(errors) {
  if (!errors || typeof errors !== 'object') return;
  Object.entries(errors).forEach(([field, msg]) => {
    const el = document.getElementById(`err_${field}`);
    if (el && msg) {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  });
}

function renderExtraImages() {
  if (!extraImagesList) return;
  extraImagesList.textContent = '';
  if (extraImagesCount) {
    extraImagesCount.textContent = `${extraImages.length}/4`;
  }
  if (btnAddExtraImage) {
    btnAddExtraImage.disabled = extraImages.length >= 4;
  }

  extraImages.forEach((url, index) => {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2 bg-white border border-[#ded9d2] rounded-xl p-2';

    const thumb = document.createElement('img');
    thumb.src = resolverImagemLocal(url);
    thumb.alt = `Imagem extra ${index + 1}`;
    thumb.className = 'w-8 h-10 object-cover rounded border border-[#eee] shrink-0';
    row.appendChild(thumb);

    const text = document.createElement('span');
    text.className = 'flex-1 text-xs text-[#333] truncate';
    text.textContent = url;
    row.appendChild(text);

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'px-2 py-1 rounded border border-[#ddd] text-xs font-semibold disabled:opacity-40 cursor-pointer';
    upBtn.textContent = '↑';
    upBtn.disabled = index === 0;
    upBtn.setAttribute('aria-label', 'Mover imagem para cima');
    upBtn.addEventListener('click', () => {
      if (index === 0) return;
      [extraImages[index - 1], extraImages[index]] = [extraImages[index], extraImages[index - 1]];
      renderExtraImages();
    });
    row.appendChild(upBtn);

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'px-2 py-1 rounded border border-[#ddd] text-xs font-semibold disabled:opacity-40 cursor-pointer';
    downBtn.textContent = '↓';
    downBtn.disabled = index === extraImages.length - 1;
    downBtn.setAttribute('aria-label', 'Mover imagem para baixo');
    downBtn.addEventListener('click', () => {
      if (index >= extraImages.length - 1) return;
      [extraImages[index + 1], extraImages[index]] = [extraImages[index], extraImages[index + 1]];
      renderExtraImages();
    });
    row.appendChild(downBtn);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer';
    removeBtn.textContent = '✕';
    removeBtn.setAttribute('aria-label', 'Remover imagem extra');
    removeBtn.addEventListener('click', () => {
      extraImages.splice(index, 1);
      renderExtraImages();
    });
    row.appendChild(removeBtn);

    extraImagesList.appendChild(row);
  });
}

if (btnAddExtraImage && extraImageInput) {
  btnAddExtraImage.addEventListener('click', () => {
    const val = extraImageInput.value.trim();
    const errEl = document.getElementById('err_extraImages');
    if (errEl) {
      errEl.classList.add('hidden');
      errEl.textContent = '';
    }

    if (!val) {
      if (errEl) {
        errEl.textContent = 'Informe o caminho ou URL da imagem extra.';
        errEl.classList.remove('hidden');
      }
      return;
    }

    if (extraImages.length >= 4) {
      if (errEl) {
        errEl.textContent = 'Permitido no máximo 4 imagens extras.';
        errEl.classList.remove('hidden');
      }
      return;
    }

    extraImages.push(val);
    extraImageInput.value = '';
    renderExtraImages();
  });
}

function resolverImagemLocal(imagem) {
  if (!imagem || imagem === 'sem-foto.jpg') return '/assets/public/images/manga&lamenlogo.webp';
  if (imagem.startsWith('http') || imagem.startsWith('/')) return imagem;
  return '/assets/public/images/' + imagem;
}

imagemInput.addEventListener('input', function () {
  previewImagem.src = resolverImagemLocal(this.value.trim());
});

async function carregarCategorias(categoryIdSelecionado) {
  try {
    const response = await fetch('/api/categories');
    const categories = await response.json();
    categories.forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = cat.name;
      if (categoryIdSelecionado && cat.id === categoryIdSelecionado) option.selected = true;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    console.error('Erro ao carregar categorias:', error);
  }
}

async function carregarProdutoParaEdicao() {
  try {
    const response = await fetch(`/api/products/${idProduto}`);
    if (!response.ok) throw new Error('Produto não encontrado');
    const product = await response.json();

    document.getElementById('name').value = product.name;
    document.getElementById('description').value = product.description || '';
    document.getElementById('price').value = product.price;
    document.getElementById('stock').value = product.stock;
    document.getElementById('image').value = product.image || '';
    previewImagem.src = resolverImagemLocal(product.image);

    document.getElementById('author').value = product.author || '';
    document.getElementById('publisher').value = product.publisher || '';
    document.getElementById('seriesName').value = product.seriesName || '';
    document.getElementById('volume').value = product.volume ?? '';
    document.getElementById('publicationYear').value = product.publicationYear ?? '';
    document.getElementById('pageCount').value = product.pageCount ?? '';
    document.getElementById('language').value = product.language || '';
    document.getElementById('isbn').value = product.isbn || '';
    document.getElementById('genres').value = Array.isArray(product.genres) ? product.genres.join(', ') : (product.genres || '');

    extraImages = Array.isArray(product.images) ? product.images.map((img) => img.url) : [];
    renderExtraImages();

    await carregarCategorias(product.categoryId);
  } catch (error) {
    console.error(error);
    formErro.textContent = 'Não foi possível carregar os dados do produto.';
    formErro.classList.remove('hidden');
  }
}

function validateClientDetails(payload) {
  const errors = {};
  const maxYear = new Date().getFullYear() + 1;

  if (payload.author && payload.author.length > 80) errors.author = 'Autor deve ter no máximo 80 caracteres.';
  if (payload.publisher && payload.publisher.length > 80) errors.publisher = 'Editora deve ter no máximo 80 caracteres.';
  if (payload.seriesName && payload.seriesName.length > 80) errors.seriesName = 'Série deve ter no máximo 80 caracteres.';
  if (payload.language && payload.language.length > 30) errors.language = 'Idioma deve ter no máximo 30 caracteres.';

  if (payload.publicationYear !== null) {
    if (!Number.isInteger(payload.publicationYear) || payload.publicationYear < 1900 || payload.publicationYear > maxYear) {
      errors.publicationYear = `Ano de publicação deve ser entre 1900 e ${maxYear}.`;
    }
  }

  if (payload.pageCount !== null) {
    if (!Number.isInteger(payload.pageCount) || payload.pageCount < 1 || payload.pageCount > 5000) {
      errors.pageCount = 'Número de páginas deve ser entre 1 e 5000.';
    }
  }

  if (payload.volume !== null) {
    if (!Number.isInteger(payload.volume) || payload.volume < 1 || payload.volume > 999) {
      errors.volume = 'Volume deve ser entre 1 e 999.';
    }
  }

  if (payload.isbn) {
    const cleaned = payload.isbn.replace(/[-\s]/g, '').toUpperCase();
    if (!/^\d{9}[\dX]$/.test(cleaned) && !/^\d{13}$/.test(cleaned)) {
      errors.isbn = 'ISBN deve ter 10 dígitos (podendo terminar em X) ou 13 dígitos.';
    }
  }

  if (payload.genres.length > 5) {
    errors.genres = 'Informe no máximo 5 gêneros.';
  } else {
    const seen = new Set();
    for (const g of payload.genres) {
      if (g.length > 20) {
        errors.genres = 'Cada gênero deve ter no máximo 20 caracteres.';
        break;
      }
      if (seen.has(g.toLowerCase())) {
        errors.genres = 'Não repita gêneros.';
        break;
      }
      seen.add(g.toLowerCase());
    }
  }

  if (payload.extraImages.length > 4) {
    errors.extraImages = 'Permitido no máximo 4 imagens extras.';
  }

  return errors;
}

function parseOptionalIntInput(id) {
  const raw = document.getElementById(id).value.trim();
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function montarPayload() {
  const genresRaw = document.getElementById('genres').value;
  const genres = genresRaw
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);

  return {
    name: document.getElementById('name').value.trim(),
    description: document.getElementById('description').value.trim(),
    price: parseFloat(document.getElementById('price').value),
    stock: parseInt(document.getElementById('stock').value, 10),
    image: document.getElementById('image').value.trim() || 'sem-foto.jpg',
    categoryId: parseInt(categorySelect.value, 10),
    author: document.getElementById('author').value.trim() || null,
    publisher: document.getElementById('publisher').value.trim() || null,
    seriesName: document.getElementById('seriesName').value.trim() || null,
    volume: parseOptionalIntInput('volume'),
    publicationYear: parseOptionalIntInput('publicationYear'),
    pageCount: parseOptionalIntInput('pageCount'),
    language: document.getElementById('language').value.trim() || null,
    isbn: document.getElementById('isbn').value.trim() || null,
    genres,
    extraImages: extraImages.slice(),
  };
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formErro.classList.add('hidden');
  clearFieldErrors();

  const payload = montarPayload();
  const clientErrors = validateClientDetails(payload);
  if (Object.keys(clientErrors).length > 0) {
    showFieldErrors(clientErrors);
    formErro.textContent = Object.values(clientErrors)[0];
    formErro.classList.remove('hidden');
    return;
  }

  btnSubmit.disabled = true;
  btnSubmit.textContent = modoEdicao ? 'Salvando...' : 'Cadastrando...';

  try {
    // Ajuste estes endpoints para as rotas reais da sua API Fastify.
    const url = modoEdicao ? `/api/products/${idProduto}` : '/api/products';
    const method = modoEdicao ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      window.location.href = '/pages/admin/admin.html';
    } else {
      const erro = await response.json().catch(() => ({}));
      showFieldErrors(erro.errors);
      formErro.textContent = erro.message || 'Erro ao salvar o produto.';
      formErro.classList.remove('hidden');
    }
  } catch (error) {
    console.error(error);
    formErro.textContent = 'Erro de conexão com o servidor.';
    formErro.classList.remove('hidden');
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = modoEdicao ? 'Salvar Alterações' : 'Cadastrar Produto';
  }
});

// ---------- Inicialização ----------
if (modoEdicao) {
  tituloForm.textContent = 'Editar Produto';
  btnSubmit.textContent = 'Salvar Alterações';
  document.title = 'Editar Produto - Manga&Lamen';
  carregarProdutoParaEdicao();
} else {
  carregarCategorias();
}
