import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../plugins/prisma.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  displayName: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export class AuthController {
  async register(request: FastifyRequest, reply: FastifyReply) {
    const data = registerSchema.parse(request.body);

    const exists = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (exists) {
      return reply.code(409).send({ message: 'E-mail já cadastrado' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        displayName: data.displayName,
      },
      select: { id: true, email: true, displayName: true, createdAt: true },
    });

    return reply.code(201).send({ user });
  }

  async login(request: FastifyRequest, reply: FastifyReply) {
    const { email, password } = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return reply.code(401).send({ message: 'Credenciais inválidas' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return reply.code(401).send({ message: 'Credenciais inválidas' });
    }

    // Gera JWT de acesso (ex.: 15 min)
    const token = await reply.jwtSign(
      { email: user.email }, // payload
      { sign: { sub: user.id, expiresIn: '15m' } }
    );

    // Opcional: enviar também em cookie httpOnly/secure
    reply.setCookie('access_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // true em produção com HTTPS
      path: '/',
      maxAge: 60 * 15,
    });

    return reply.send({
      accessToken: token,
      user: { id: user.id, email: user.email, displayName: user.displayName },
    });
  }

  async me(request: FastifyRequest, reply: FastifyReply) {
    const userId = request.user?.sub as string | undefined;
    if (!userId) return reply.code(401).send({ message: 'Unauthorized' });

    const me = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, displayName: true, createdAt: true },
    });

    if (!me) return reply.code(404).send({ message: 'User not found' });
    return reply.send({ user: me });
  }
}

export class AuthRoutes {
  constructor(private readonly controller: AuthController) {}

  public async register(app: FastifyInstance) {
    app.post('/auth/register', this.controller.register.bind(this.controller));
    app.post('/auth/login', this.controller.login.bind(this.controller));
    app.get(
      '/me',
      { preHandler: [app.authenticate] },
      this.controller.me.bind(this.controller)
    );
  }
}
