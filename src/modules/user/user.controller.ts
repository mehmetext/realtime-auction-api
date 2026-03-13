import { Request, Response } from 'express';
import { UserService } from './user.service';

export class UserController {
  constructor(private readonly userService: UserService) {}

  getUserById = async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id || typeof id !== 'string') {
      throw new Error('User ID is required');
    }

    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new Error('User not found');
    }

    return res.status(200).json(user);
  };
}
