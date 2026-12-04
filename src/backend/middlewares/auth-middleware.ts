import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../config/database.js';

// Garante que existe um token válido e com tokenVersion compatível — bloqueia acesso anônimo ou revogado
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({ message: 'Unauthorized' });
  }

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
    select: { tokenVersion: true, deletedAt: true },
  });

  const tokenVersion = request.user.tokenVersion ?? 0;
  if (!user || user.deletedAt || tokenVersion !== user.tokenVersion) {
    return reply.status(401).send({ message: 'Unauthorized' });
  }
}

// Deve rodar SEMPRE depois de authenticate no preHandler
export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  if (request.user.role !== 'ADMIN') {
    return reply.status(403).send({ message: 'Forbidden: admin access required' });
  }
}