import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { NotFoundError, UnauthorizedError } from '../../common/errors';
import { ENV } from '../../core/env';
import { redis } from '../../core/redis';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { User } from '../user/user.entity';
import { UserService } from '../user/user.service';
import { LoginUserDto } from './schemas/login-user.schema';

export class AuthService {
  constructor(private readonly userService: UserService) {}

  async register(createUserDto: CreateUserDto) {
    const user = await this.userService.createUser(createUserDto);

    return this.#generateLoginResponse(user);
  }

  async login(loginUserDto: LoginUserDto) {
    const user = await this.userService.getUserByEmail(loginUserDto.body.email);

    if (!user) {
      throw new UnauthorizedError();
    }

    const isPasswordValid = await bcrypt.compare(loginUserDto.body.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedError();
    }

    return this.#generateLoginResponse(user);
  }

  async #generateLoginResponse(user: User) {
    const isDevelopment = ENV.NODE_ENV === 'development';

    const accessToken = jwt.sign({ sub: user.id }, ENV.JWT_ACCESS_TOKEN_SECRET, {
      expiresIn: isDevelopment ? '15d' : '10m',
    });

    const refreshToken = randomUUID();

    redis.set(`refresh-token:${refreshToken}`, user.id, 'EX', 60 * 60 * 24 * 7);

    const userWithoutPassword = { ...user, password: undefined };

    const redisPipeline = redis.pipeline();
    redisPipeline.hset(`user:${user.id}`, {
      id: user.id,
      email: user.email,
      role: user.role,
      balance: user.balance,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
    redisPipeline.expire(`user:${user.id}`, isDevelopment ? 60 * 60 * 24 * 15 : 60 * 15); // 5 minutes after access token
    await redisPipeline.exec();

    return { accessToken, refreshToken, user: userWithoutPassword };
  }

  async refreshToken(refreshToken: string) {
    const userId = await redis.get(`refresh-token:${refreshToken}`);

    if (!userId) {
      throw new UnauthorizedError();
    }

    await redis.del(`refresh-token:${refreshToken}`);

    const user = await this.userService.getUserById(userId);

    if (!user) {
      throw new NotFoundError();
    }

    return this.#generateLoginResponse(user);
  }

  async logout(refreshToken: string) {
    await redis.del(`refresh-token:${refreshToken}`);
  }
}
