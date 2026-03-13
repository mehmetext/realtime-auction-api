import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginUserDto } from './schemas/login-user.schema';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await this.authService.register({ email, password });
    return res.status(201).json(user);
  };

  login = async (req: Request, res: Response) => {
    const result = await this.authService.login(req.body as LoginUserDto);

    return res.status(200).json(result);
  };

  refreshToken = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    const result = await this.authService.refreshToken(refreshToken);

    return res.status(200).json(result);
  };

  logout = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    await this.authService.logout(refreshToken);

    return res.status(204).send();
  };

  me = async (req: Request, res: Response) => {
    console.log(req.user);
    return res.status(200).json({ message: 'Hello World' });
  };
}
