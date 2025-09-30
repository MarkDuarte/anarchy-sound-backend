import 'dotenv/config';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

function toNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const n = Number(raw);
  if (Number.isNaN(n)) {
    throw new Error(`Env var ${name} must be a number, got "${raw}"`);
  }
  return n;
}

export const ENV = {
  PORT: toNumber('PORT', 3333), // agora existe
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  DATABASE_URL: required('DATABASE_URL'),
  JWT_SECRET: required('JWT_SECRET'),
};
