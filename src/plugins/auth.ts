import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import cookie from '@fastify/cookie';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ENV } from '../env.js';
class AuthPlugin {

  constructor(private readonly jwtSecret: string) {}

  public async register(app: FastifyInstance) {
    await app.register(cookie, {
      hook: 'onRequest',
    });

    await app.register(jwt, {
      secret: this.jwtSecret,
      cookie: {
        cookieName: 'access_token',
        signed: false,
      },
    });

    app.decorate('authenticate', this.authenticate(app));
  }

  private authenticate(app: FastifyInstance) {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const auth = request.headers.authorization as string | undefined;
        if (auth?.startsWith('Bearer ')) {
          await request.jwtVerify();
          return;
        }

        const token = (request.cookies as Record<string, string | undefined>)?.access_token;
        if (!token) throw new Error('No token');

        const payload = app.jwt.verify(token) as { sub: string; email: string };
        (request as any).user = { sub: payload.sub, email: payload.email };
      } catch {
        return reply.code(401).send({ message: 'Unauthorized' });
      }
    };
  }
}

export default fp(async (app: FastifyInstance) => {
  const plugin = new AuthPlugin(ENV.JWT_SECRET);
  await plugin.register(app);
});

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { email: string };
    user: { sub: string; email: string };
  }
}

