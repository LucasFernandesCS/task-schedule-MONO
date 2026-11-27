import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createApp } from './app';

const config = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
}).parse(process.env);

const db = new PrismaClient();

async function start() {
  await db.$connect();
  const server = createApp(db).listen(config.PORT, () => {
    console.log(`API em execução na porta ${config.PORT}`);
  });
  const stop = () => server.close(() => { void db.$disconnect(); });
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}

start().catch(() => {
  console.error('Falha ao iniciar a API. Verifique a configuração do PostgreSQL.');
  process.exitCode = 1;
});
