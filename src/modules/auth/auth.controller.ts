import { Request, Response } from 'express';
import { BadRequestError } from '../../common/errors';
import { BaseResponse } from '../../core/base-response';
import { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const user = await this.authService.register({ email, password });
    return new BaseResponse(res).created(user);
  };

  login = async (req: Request, res: Response) => {
    const result = await this.authService.login({
      body: req.body,
    });

    return new BaseResponse(res).ok(result);
  };

  refreshToken = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new BadRequestError('Refresh token is required');
    }

    const result = await this.authService.refreshToken(refreshToken);

    return new BaseResponse(res).ok(result);
  };

  logout = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new BadRequestError('Refresh token is required');
    }

    await this.authService.logout(refreshToken);

    return new BaseResponse(res).noContent();
  };

  me = async (req: Request, res: Response) => {
    console.log(req.user);
    return new BaseResponse(res).ok({ message: 'Hello World' });
  };
}
