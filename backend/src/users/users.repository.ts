import { Prisma, PrismaClient } from '@prisma/client';
import { DomainError } from '../shared/errors';

export class UsersRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(data: { name: string; email: string; passwordHash: string }) {
    try {
      return await this.db.user.create({
        data,
        select: { id: true, name: true, email: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DomainError('EMAIL_IN_USE');
      }
      throw error;
    }
  }

  credentials(email: string) {
    return this.db.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  }
}
