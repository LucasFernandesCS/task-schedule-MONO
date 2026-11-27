import { Request, Response } from 'express';
import { bearerToken } from '../middlewares/authentication';
import { loginSchema } from './sessions.schemas';
import { SessionsService } from './sessions.service';

export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  login = async (req: Request, res: Response) => {
    const { email, password } = loginSchema.parse(req.body);
    res.set('Cache-Control', 'no-store').status(201).json(await this.sessions.login(email, password));
  };

  logout = async (req: Request, res: Response) => {
    await this.sessions.logout(bearerToken(req));
    res.sendStatus(204);
  };
}
