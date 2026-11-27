import { UsersRepository } from './users.repository';
import { Registration } from './users.schemas';
import { hashPassword } from './password';

export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async register({ name, email, password }: Registration) {
    return this.users.create({ name, email, passwordHash: await hashPassword(password) });
  }
}
