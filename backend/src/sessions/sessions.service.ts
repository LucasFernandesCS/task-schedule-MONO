import { createHash, randomBytes } from 'node:crypto';
import { Clock } from '../shared/clock';
import { DomainError } from '../shared/errors';
import { UsersRepository } from '../users/users.repository';
import { verifyPassword } from '../users/password';
import { SessionsRepository } from './sessions.repository';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export class SessionsService {
  constructor(
    private readonly sessions: SessionsRepository,
    private readonly users: UsersRepository,
    private readonly clock: Clock,
  ) {}

  async login(email: string, password: string) {
    const user = await this.users.credentials(email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new DomainError('INVALID_CREDENTIALS');
    }
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.clock().getTime() + 60 * 60 * 1000);
    await this.sessions.create(digest(token), user.id, expiresAt);
    return { token, expiresAt };
  }

  async authenticate(token: string) {
    const session = await this.sessions.active(digest(token), this.clock());
    if (!session) throw new DomainError('INVALID_SESSION');
    return session.userId;
  }

  async logout(token: string) {
    const { count } = await this.sessions.revoke(digest(token), this.clock());
    if (!count) throw new DomainError('INVALID_SESSION');
  }
}
