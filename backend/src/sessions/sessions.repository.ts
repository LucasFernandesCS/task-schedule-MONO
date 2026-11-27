import { PrismaClient } from '@prisma/client';

export class SessionsRepository {
  constructor(private readonly db: PrismaClient) {}

  create(tokenHash: string, userId: string, expiresAt: Date) {
    return this.db.session.create({ data: { tokenHash, userId, expiresAt } });
  }

  active(tokenHash: string, now: Date) {
    return this.db.session.findUnique({
      where: { tokenHash, expiresAt: { gt: now } },
      select: { userId: true },
    });
  }

  revoke(tokenHash: string, now: Date) {
    return this.db.session.deleteMany({ where: { tokenHash, expiresAt: { gt: now } } });
  }
}
