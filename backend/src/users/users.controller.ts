import { Request, Response } from 'express';
import { UsersService } from './users.service';
import { registrationSchema } from './users.schemas';

export class UsersController {
  constructor(private readonly users: UsersService) {}

  register = async (req: Request, res: Response) => {
    const user = await this.users.register(registrationSchema.parse(req.body));
    res.status(201).json(user);
  };
}
