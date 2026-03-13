import { Router } from 'express';
import { AppDataSource } from '../../common/database/data-source';
import { UserController } from './user.controller';
import { User } from './user.entity';
import { UserService } from './user.service';

export class UserRouter {
  #router: Router;
  #userController: UserController;

  constructor() {
    this.#userController = new UserController(new UserService(AppDataSource.getRepository(User)));

    this.#router = Router();
    this.initializeRoutes();
  }

  initializeRoutes(): void {
    this.#router.get('/:id', this.#userController.getUserById);
  }

  getRouter(): Router {
    return this.#router;
  }
}
