import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../config/database.js';
import { AppError } from '../utils/app-error.js';
import { serializeProduct, validateProductDetailsInput } from '../utils/product-helpers.js';

export const productController = {
  async list(request: FastifyRequest, reply: FastifyReply) {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      include: {
        category: true,
        images: { orderBy: { position: 'asc' } },
      },
      orderBy: { id: 'asc' }
    });
    return reply.status(200).send(products.map(serializeProduct));
  },

  async getById(request: FastifyRequest, reply: FastifyReply) {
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

    return reply.status(200).send(serializeProduct(product));
  },

  async create(request: FastifyRequest, reply: FastifyReply) {
    const body = (request.body ?? {}) as Record<string, unknown>;
    const { name, description, price, stock, image, categoryId } = body as {
      name: string;
      description?: string;
      price: number;
      stock?: number;
      image?: string;
      categoryId: number;
    };

    if (!name || price === undefined || !categoryId) {
      throw new AppError('Name, price and categoryId are required', 400);
    }

    const { data: details, errors } = validateProductDetailsInput(body);
    if (Object.keys(errors).length > 0) {
      const firstMessage = Object.values(errors)[0];
      return reply.status(400).send({ message: firstMessage, errors });
    }

    const categoryExists = await prisma.category.findUnique({ where: { id: Number(categoryId) } });
    if (!categoryExists) {
      throw new AppError('Target category not found', 404);
    }

    const extraImages = details.extraImages ?? [];

    const newProduct = await prisma.product.create({
      data: {
        name: String(name).trim(),
        description: typeof description === 'string' ? description : '',
        price: Number(price),
        stock: Number(stock ?? 0),
        image: typeof image === 'string' && image.trim() ? image.trim() : 'sem-foto.jpg',
        categoryId: Number(categoryId),
        author: details.author,
        publisher: details.publisher,
        publicationYear: details.publicationYear,
        pageCount: details.pageCount,
        language: details.language,
        isbn: details.isbn,
        volume: details.volume,
        seriesName: details.seriesName,
        genres: details.genres,
        images: extraImages.length > 0
          ? {
              create: extraImages.map((url, index) => ({
                url,
                position: index,
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        images: { orderBy: { position: 'asc' } },
      },
    });

    return reply.status(201).send(serializeProduct(newProduct));
  },

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const productId = Number(id);
    const body = (request.body ?? {}) as Record<string, unknown>;

    const { name, description, price, stock, image, categoryId } = body as {
      name: string;
      description?: string;
      price: number;
      stock?: number;
      image?: string;
      categoryId: number;
    };

    if (isNaN(productId)) {
      throw new AppError('Invalid product ID', 400);
    }

    const { data: details, errors } = validateProductDetailsInput(body);
    if (Object.keys(errors).length > 0) {
      const firstMessage = Object.values(errors)[0];
      return reply.status(400).send({ message: firstMessage, errors });
    }

    const productExists = await prisma.product.findUnique({ where: { id: productId } });
    if (!productExists || productExists.deletedAt) {
      throw new AppError('Product not found', 404);
    }

    const categoryExists = await prisma.category.findUnique({ where: { id: Number(categoryId) } });
    if (!categoryExists) {
      throw new AppError('Target category not found', 404);
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      if (details.extraImages !== undefined) {
        await tx.productImage.deleteMany({ where: { productId } });
      }

      return tx.product.update({
        where: { id: productId },
        data: {
          name: String(name).trim(),
          description: typeof description === 'string' ? description : '',
          price: Number(price),
          stock: Number(stock ?? 0),
          image: typeof image === 'string' && image.trim() ? image.trim() : 'sem-foto.jpg',
          categoryId: Number(categoryId),
          author: details.author,
          publisher: details.publisher,
          publicationYear: details.publicationYear,
          pageCount: details.pageCount,
          language: details.language,
          isbn: details.isbn,
          volume: details.volume,
          seriesName: details.seriesName,
          genres: details.genres,
          images: details.extraImages !== undefined && details.extraImages.length > 0
            ? {
                create: details.extraImages.map((url, index) => ({
                  url,
                  position: index,
                })),
              }
            : undefined,
        },
        include: {
          category: true,
          images: { orderBy: { position: 'asc' } },
        },
      });
    });

    return reply.status(200).send(serializeProduct(updatedProduct));
  },

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const productId = Number(id);

    if (isNaN(productId)) {
      throw new AppError('Invalid product ID', 400);
    }

    const result = await prisma.product.updateMany({
      where: {
        id: productId,
        deletedAt: null
      },
      data: {
        deletedAt: new Date()
      }
    });

    if (result.count === 0) {
      throw new AppError('Product not found', 404);
    }

    return reply.status(200).send({ message: 'Product successfully removed' });
  }
};