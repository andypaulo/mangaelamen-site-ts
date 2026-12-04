const MAX_TEXT_80 = 80;
const MAX_LANGUAGE_30 = 30;
const MIN_YEAR = 1900;
const MAX_PAGES = 5000;
const MAX_VOLUME = 999;
const MAX_GENRES = 5;
const MAX_GENRE_LEN = 20;
const MAX_EXTRA_IMAGES = 4;

export interface ValidatedProductDetails {
  author: string | null;
  publisher: string | null;
  publicationYear: number | null;
  pageCount: number | null;
  language: string | null;
  isbn: string | null;
  volume: number | null;
  seriesName: string | null;
  genres: string | null;
  extraImages?: string[];
}

function normalizeOptionalString(
  raw: unknown,
  field: string,
  label: string,
  maxLen: number,
  errors: Record<string, string>
): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') {
    errors[field] = `${label} inválido.`;
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLen) {
    errors[field] = `${label} deve ter no máximo ${maxLen} caracteres.`;
    return null;
  }
  return trimmed;
}

function normalizeOptionalInt(
  raw: unknown,
  field: string,
  label: string,
  min: number,
  max: number,
  errors: Record<string, string>
): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isInteger(num) || num < min || num > max) {
    errors[field] = `${label} deve ser um número inteiro entre ${min} e ${max}.`;
    return null;
  }
  return num;
}

function normalizeIsbn(raw: unknown, errors: Record<string, string>): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string') {
    errors.isbn = 'ISBN inválido.';
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const cleaned = trimmed.replace(/[-\s]/g, '').toUpperCase();
  const isIsbn10 = /^\d{9}[\dX]$/.test(cleaned);
  const isIsbn13 = /^\d{13}$/.test(cleaned);
  if (!isIsbn10 && !isIsbn13) {
    errors.isbn = 'ISBN deve ter 10 dígitos (podendo terminar em X) ou 13 dígitos.';
    return null;
  }
  return cleaned;
}

function normalizeGenres(raw: unknown, errors: Record<string, string>): string | null {
  if (raw === undefined || raw === null || raw === '') return null;

  let list: string[];
  if (Array.isArray(raw)) {
    if (!raw.every((item) => typeof item === 'string')) {
      errors.genres = 'Gêneros inválidos.';
      return null;
    }
    list = raw.map((item) => item.trim()).filter(Boolean);
  } else if (typeof raw === 'string') {
    list = raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  } else {
    errors.genres = 'Gêneros inválidos.';
    return null;
  }

  if (list.length === 0) return null;
  if (list.length > MAX_GENRES) {
    errors.genres = `Informe no máximo ${MAX_GENRES} gêneros.`;
    return null;
  }

  const seen = new Set<string>();
  for (const genre of list) {
    if (genre.length > MAX_GENRE_LEN) {
      errors.genres = `Cada gênero deve ter no máximo ${MAX_GENRE_LEN} caracteres.`;
      return null;
    }
    const key = genre.toLowerCase();
    if (seen.has(key)) {
      errors.genres = 'Não repita gêneros.';
      return null;
    }
    seen.add(key);
  }

  return list.join(', ');
}

function normalizeExtraImages(raw: unknown, errors: Record<string, string>): string[] | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.extraImages = 'Lista de imagens extras inválida.';
    return undefined;
  }

  if (raw.length > MAX_EXTRA_IMAGES) {
    errors.extraImages = `Permitido no máximo ${MAX_EXTRA_IMAGES} imagens extras.`;
    return undefined;
  }

  const normalized: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') {
      errors.extraImages = 'Imagem extra inválida.';
      return undefined;
    }
    const trimmed = item.trim();
    if (!trimmed) {
      errors.extraImages = 'Imagem extra não pode estar vazia.';
      return undefined;
    }
    if (trimmed.length > 300 || trimmed.includes('..')) {
      errors.extraImages = 'Caminho ou URL de imagem extra inválido.';
      return undefined;
    }
    normalized.push(trimmed);
  }

  return normalized;
}

export function validateProductDetailsInput(body: Record<string, unknown>): {
  data: ValidatedProductDetails;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const maxYear = new Date().getFullYear() + 1;

  const data: ValidatedProductDetails = {
    author: normalizeOptionalString(body.author, 'author', 'Autor', MAX_TEXT_80, errors),
    publisher: normalizeOptionalString(body.publisher, 'publisher', 'Editora', MAX_TEXT_80, errors),
    seriesName: normalizeOptionalString(body.seriesName, 'seriesName', 'Série', MAX_TEXT_80, errors),
    language: normalizeOptionalString(body.language, 'language', 'Idioma', MAX_LANGUAGE_30, errors),
    publicationYear: normalizeOptionalInt(body.publicationYear, 'publicationYear', 'Ano de publicação', MIN_YEAR, maxYear, errors),
    pageCount: normalizeOptionalInt(body.pageCount, 'pageCount', 'Número de páginas', 1, MAX_PAGES, errors),
    volume: normalizeOptionalInt(body.volume, 'volume', 'Volume', 1, MAX_VOLUME, errors),
    isbn: normalizeIsbn(body.isbn, errors),
    genres: normalizeGenres(body.genres, errors),
    extraImages: normalizeExtraImages(body.extraImages, errors),
  };

  return { data, errors };
}

export function parseGenres(genresText: string | null | undefined): string[] {
  if (!genresText) return [];
  return genresText
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);
}

export function serializeProduct<T extends { genres?: string | null; images?: Array<{ id: string; url: string; position: number; createdAt: Date }> }>(
  product: T
) {
  return {
    ...product,
    genres: parseGenres(product.genres),
    images: (product.images ?? []).slice().sort((a, b) => a.position - b.position),
  };
}
