import { FastifyInstance } from 'fastify';
import { reviewController } from '../controllers/review-controller.js';
import { authenticate, requireAdmin } from '../middlewares/auth-middleware.js';

export async function reviewRoutes(server: FastifyInstance) {
  server.get('/storefront/products/:id/reviews', reviewController.listPublicByProduct);
  server.get('/storefront/products/:id/my-review', { preHandler: [authenticate] }, reviewController.getMyReviewForProduct);
  server.post('/products/:id/reviews', { preHandler: [authenticate] }, reviewController.create);
  server.patch('/reviews/:id', { preHandler: [authenticate] }, reviewController.updateOwn);
  server.delete('/reviews/:id', { preHandler: [authenticate] }, reviewController.deleteOwn);
  server.get('/profile/reviews', { preHandler: [authenticate] }, reviewController.listMyProfileReviews);
  server.get('/admin/reviews', { preHandler: [authenticate, requireAdmin] }, reviewController.listAdminReviews);
  server.patch('/admin/reviews/:id/hidden', { preHandler: [authenticate, requireAdmin] }, reviewController.setReviewHidden);
}
