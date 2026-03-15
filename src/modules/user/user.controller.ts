import { Request, Response } from 'express';
import { BadRequestError, NotFoundError } from '../../common/errors';
import { BaseResponse } from '../../core/base-response';
import { UserService } from './user.service';

export class UserController {
  constructor(private readonly userService: UserService) {}

  getUserById = async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id || typeof id !== 'string') {
      throw new BadRequestError('User ID is required');
    }

    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return new BaseResponse(res).ok(user);
  };
}
