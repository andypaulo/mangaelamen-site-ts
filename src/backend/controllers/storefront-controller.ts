import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../config/database.js';
import { Prisma } from '../generated/prisma/client.js';
import { AppError } from '../utils/app-error.js';
import { serializeProduct } from '../utils/product-helpers.js';

async function attachReviewStats<T extends { id: number }>(items: T[]) {
  const ids = items.map((p) => p.id);
  const reviewStatsMap = new Map<number, { ratingAverage: number; reviewCount: number }>();

  if (ids.length > 0) {
    const grouped = await prisma.review.groupBy({
      by: ['productId'],
      where: {
        productId: { in: ids },
        isHidden: false,
      },
      _avg: { rating: true },
      _count: { _all: true },
    });

    for (const row of grouped) {
      reviewStatsMap.set(row.productId, {
        ratingAverage: row._avg.rating ? Math.round(row._avg.rating * 10) / 10 : 0,
        reviewCount: row._count._all,
      });
    }
  }

  return items.map((item) => {
    const stats = reviewStatsMap.get(item.id);
    return {
      ...item,
      ratingAverage: stats ? stats.ratingAverage : 0,
      reviewCount: stats ? stats.reviewCount : 0,
    };
  });
}

export const storefrontController = {
  async getProducts(request: FastifyRequest, reply: FastifyReply) {
    const { categoryId, search, page } = request.query as {
      categoryId?: string;
      search?: string;
      page?: string;
    };

    const limit = 12;
    const currentPage = Math.max(1, Number(page || 1));
    const offset = (currentPage - 1) * limit;

    const whereClause: Prisma.ProductWhereInput = {
      deletedAt: null,
    };

    if (categoryId) {
      whereClause.categoryId = Number(categoryId);
    }

    if (search) {
      whereClause.name = { contains: search };
    }

    const totalProducts = await prisma.product.count({ where: whereClause });
    const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

    const products = await prisma.product.findMany({
      where: whereClause,
      take: limit,
      skip: offset,
      orderBy: [{ stock: 'desc' }, { id: 'asc' }],
      include: {
        category: true,
        images: { orderBy: { position: 'asc' } },
      }
    });

    const productsWithRatings = await attachReviewStats(products.map(serializeProduct));

    return reply.status(200).send({
      products: productsWithRatings,
      pagination: { currentPage, totalPages, totalProducts }
    });
  },

  async getProductDetails(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const productId = Number(id);

    if (isNaN(productId)) {
      throw new AppError('Invalid product ID', 400);
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: true,
        images: { orderBy: { position: 'asc' } },
      }
    });

    if (!product || product.deletedAt) {
      throw new AppError('Product not found', 404);
    }

    const seenIds = new Set<number>([product.id]);
    const relatedCandidates: Array<{
      id: number;
      name: string;
      description: string;
      price: number;
      stock: number;
      image: string;
      categoryId: number;
      category: { id: number; name: string; slug: string };
    }> = [];

    const addCandidates = (rows: typeof relatedCandidates) => {
      for (const row of rows) {
        if (relatedCandidates.length >= 4) break;
        if (!seenIds.has(row.id)) {
          seenIds.add(row.id);
          relatedCandidates.push(row);
        }
      }
    };

    const relatedSelect = {
      id: true,
      name: true,
      description: true,
      price: true,
      stock: true,
      image: true,
      categoryId: true,
      category: { select: { id: true, name: true, slug: true } },
    };

    if (product.seriesName) {
      const sameSeries = await prisma.product.findMany({
        where: { seriesName: product.seriesName, id: { notIn: Array.from(seenIds) }, deletedAt: null },
        orderBy: [{ volume: 'asc' }, { id: 'asc' }],
        take: 4,
        select: relatedSelect,
      });
      addCandidates(sameSeries);
    }

    if (relatedCandidates.length < 4 && product.author) {
      const sameAuthor = await prisma.product.findMany({
        where: { author: product.author, id: { notIn: Array.from(seenIds) }, deletedAt: null },
        orderBy: { id: 'asc' },
        take: 4 - relatedCandidates.length,
        select: relatedSelect,
      });
      addCandidates(sameAuthor);
    }

    if (relatedCandidates.length < 4) {
      const sameCategory = await prisma.product.findMany({
        where: { categoryId: product.categoryId, id: { notIn: Array.from(seenIds) }, deletedAt: null },
        orderBy: { id: 'asc' },
        take: 4 - relatedCandidates.length,
        select: relatedSelect,
      });
      addCandidates(sameCategory);
    }

    const relatedProducts = await attachReviewStats(relatedCandidates);

    return reply.status(200).send({
      product: serializeProduct(product),
      relatedProducts,
    });
  },

  async getSearchSuggestions(request: FastifyRequest, reply: FastifyReply) {
    const { search } = request.query as { search: string };
    if (!search || search.length < 2) return reply.status(200).send([]);

    const suggestions = await prisma.product.findMany({
      where: { name: { contains: search }, deletedAt: null },
      take: 5,
      select: { id: true, name: true }
    });

    return reply.status(200).send(suggestions);
  }
};