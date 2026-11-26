import '@fastify/jwt';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { id: string; role: string; tokenVersion?: number };
    user: { id: string; role: string; tokenVersion?: number };
  }
}