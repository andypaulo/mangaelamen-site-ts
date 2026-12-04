import { prisma } from '../config/database.js';
import { AppError } from './app-error.js';

export async function getAuthenticatedUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      role: true,
      createdAt: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt) {
    throw new AppError('Unauthorized', 401);
  }

  return user;
}
