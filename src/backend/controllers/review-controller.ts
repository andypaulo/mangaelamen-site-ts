import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma, Prisma } from '../config/database.js';
import { AppError } from '../utils/app-error.js';

const REVIEWS_PAGE_SIZE = 10;
const MAX_COMMENT_LENGTH = 1000;

function parseProductId(rawId: string): number {
  const productId = Number(rawId);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new AppError('Invalid product ID', 400);
  }
  return productId;
}

function validateReviewInput(body: unknown): { rating: number; comment: string | null } {
  const { rating, comment } = (body ?? {}) as { rating?: unknown; comment?: unknown };

  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('A nota deve ser um número inteiro entre 1 e 5', 400);
  }

  let normalizedComment: string | null = null;
  if (comment !== undefined && comment !== null) {
    if (typeof comment !== 'string') {
      throw new AppError('Comentário inválido', 400);
    }
    const trimmed = comment.trim();
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      throw new AppError(`O comentário deve ter no máximo ${MAX_COMMENT_LENGTH} caracteres`, 400);
    }
    normalizedComment = trimmed.length > 0 ? trimmed : null;
  }

  return { rating, comment: normalizedComment };
}

async function ensureActiveProduct(productId: number) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, deletedAt: true },
  });

  if (!product || product.deletedAt) {
    throw new AppError('Produto não encontrado', 404);
  }

  return product;
}

async function hasDeliveredPurchase(userId: string, productId: number): Promise<boolean> {
  const deliveredItem = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: {
        userId,
        status: 'DELIVERED',
      },
    },
    select: { id: true },
  });

  return Boolean(deliveredItem);
}

function getFirstName(fullName: string): string {
  const trimmed = (fullName || '').trim();
  if (!trimmed) return 'Cliente';
  return trimmed.split(/\s+/)[0];
}

function roundAverage(value: number | null | undefined): number {
  if (!value) return 0;
  return Math.round(value * 10) / 10;
}

export const reviewController = {
  async listPublicByProduct(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { page } = request.query as { page?: string };

    const productId = parseProductId(id);
    await ensureActiveProduct(productId);

    const parsedPage = Number(page || 1);
    const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
    const skip = (currentPage - 1) * REVIEWS_PAGE_SIZE;

    const where = { productId, isHidden: false };

    const [aggregate, reviews] = await Promise.all([
      prisma.review.aggregate({
        where,
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: REVIEWS_PAGE_SIZE,
        skip,
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          user: {
            select: { name: true },
          },
        },
      }),
    ]);

    const total = aggregate._count._all;
    const totalPages = Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE));

    return reply.status(200).send({
      average: roundAverage(aggregate._avg.rating),
      total,
      pagination: {
        currentPage,
        totalPages,
        pageSize: REVIEWS_PAGE_SIZE,
      },
      items: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        authorFirstName: getFirstName(review.user.name),
      })),
    });
  },

  async getMyReviewForProduct(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const productId = parseProductId(id);
    await ensureActiveProduct(productId);

    const userId = request.user.id;

    const existingReview = await prisma.review.findUnique({
      where: {
        userId_productId: { userId, productId },
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        isHidden: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (existingReview) {
      return reply.status(200).send({
        canReview: false,
        review: existingReview,
      });
    }

    const canReview = await hasDeliveredPurchase(userId, productId);
    return reply.status(200).send({
      canReview,
      review: null,
    });
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const productId = parseProductId(id);
    await ensureActiveProduct(productId);

    const userId = request.user.id;
    const eligible = await hasDeliveredPurchase(userId, productId);
    if (!eligible) {
      throw new AppError('Você só pode avaliar mangás após a entrega do pedido.', 403);
    }

    const { rating, comment } = validateReviewInput(request.body);

    try {
      const review = await prisma.review.create({
        data: {
          userId,
          productId,
          rating,
          comment,
        },
        select: {
          id: true,
          rating: true,
          comment: true,
          isHidden: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return reply.status(201).send(review);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError('Você já avaliou este mangá.', 409);
      }
      throw error;
    }
  },

  async updateOwn(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    if (!id || typeof id !== 'string') {
      throw new AppError('Invalid review ID', 400);
    }

    const { rating, comment } = validateReviewInput(request.body);
    const userId = request.user.id;

    const existing = await prisma.review.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError('Avaliação não encontrada', 404);
    }

    // Never touch isHidden on author update: hidden reviews stay hidden
    const updated = await prisma.review.update({
      where: { id: existing.id },
      data: { rating, comment },
      select: {
        id: true,
        rating: true,
        comment: true,
        isHidden: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return reply.status(200).send(updated);
  },

  async deleteOwn(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    if (!id || typeof id !== 'string') {
      throw new AppError('Invalid review ID', 400);
    }

    const userId = request.user.id;

    const result = await prisma.review.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new AppError('Avaliação não encontrada', 404);
    }

    return reply.status(200).send({ message: 'Avaliação excluída com sucesso' });
  },

  async listMyProfileReviews(request: FastifyRequest, reply: FastifyReply) {
    const userId = request.user.id;

    const reviews = await prisma.review.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        productId: true,
        rating: true,
        comment: true,
        isHidden: true,
        createdAt: true,
        updatedAt: true,
        product: {
          select: {
            id: true,
            name: true,
            image: true,
            deletedAt: true,
          },
        },
      },
    });

    return reply.status(200).send({ reviews });
  },

  async listAdminReviews(request: FastifyRequest, reply: FastifyReply) {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        rating: true,
        comment: true,
        isHidden: true,
        createdAt: true,
        updatedAt: true,
        product: {
          select: {
            id: true,
            name: true,
            deletedAt: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return reply.status(200).send({ reviews });
  },

  async setReviewHidden(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { hidden } = (request.body ?? {}) as { hidden?: unknown };

    if (!id || typeof id !== 'string') {
      throw new AppError('Invalid review ID', 400);
    }

    if (typeof hidden !== 'boolean') {
      throw new AppError('O campo hidden deve ser booleano', 400);
    }

    try {
      const updated = await prisma.review.update({
        where: { id },
        data: { isHidden: hidden },
        select: {
          id: true,
          isHidden: true,
        },
      });

      return reply.status(200).send(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new AppError('Avaliação não encontrada', 404);
      }
      throw error;
    }
  },
};
