import { Router } from 'express';
import { AppDataSource } from '../../common/database/data-source';
import { authenticate } from '../../common/middlewares/authenticate.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { User } from '../user/user.entity';
import { UserService } from '../user/user.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { loginUserSchema } from './schemas/login-user.schema';

export class AuthRouter {
  #router: Router;
  #authController: AuthController;

  constructor() {
    this.#authController = new AuthController(
      new AuthService(new UserService(AppDataSource.getRepository(User))),
    );

    this.#router = Router();
    this.initializeRoutes();
  }

  initializeRoutes(): void {
    this.#router.post('/register', this.#authController.register);
    this.#router.post('/login', validate(loginUserSchema), this.#authController.login);
    this.#router.post('/refresh', this.#authController.refreshToken);
    this.#router.post('/logout', this.#authController.logout);
    this.#router.get('/me', authenticate, this.#authController.me);
  }

  getRouter(): Router {
    return this.#router;
  }
}
