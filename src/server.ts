import Fastify from 'fastify';
import { ENV } from './env.js';
import authPlugin from './plugins/auth.js';
import { AuthController, AuthRoutes } from './routes/auth.routes.js';

async function buildServer() {
  const app = Fastify({ logger: true });

  await app.register(authPlugin);

  const authController = new AuthController();
  const authRoutes = new AuthRoutes(authController);
  await authRoutes.register(app);

  app.get('/health', async () => ({ ok: true }));

  await app.listen({ port: ENV.PORT, host: '0.0.0.0' });
  app.log.info(`HTTP server running on port ${ENV.PORT}`);
}

buildServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
