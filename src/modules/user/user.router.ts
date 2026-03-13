import { Router } from 'express';
import { authenticate } from '../../common/middlewares/authenticate.middleware';
import { userRoleMiddleware } from '../../common/middlewares/user-role.middleware';
import { AppDataSource } from '../../core/database/data-source';
import { UserController } from './user.controller';
import { User, UserRole } from './user.entity';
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
    this.#router.get(
      '/:id',
      authenticate,
      userRoleMiddleware(UserRole.ADMIN),
      this.#userController.getUserById,
    );
  }

  getRouter(): Router {
    return this.#router;
  }
}
