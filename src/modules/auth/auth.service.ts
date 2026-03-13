import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { redis } from '../../common/redis';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { User } from '../user/user.entity';
import { UserService } from '../user/user.service';
import { LoginUserDto } from './schemas/login-user.schema';

export class AuthService {
  constructor(private readonly userService: UserService) {
    if (!process.env.JWT_ACCESS_TOKEN_SECRET) {
      throw new Error('JWT_ACCESS_TOKEN_SECRET is not set');
    }
    if (!process.env.JWT_REFRESH_TOKEN_SECRET) {
      throw new Error('JWT_REFRESH_TOKEN_SECRET is not set');
    }
  }

  async register(createUserDto: CreateUserDto) {
    const user = await this.userService.createUser(createUserDto);

    return this.#generateLoginResponse(user);
  }

  async login(loginUserDto: LoginUserDto) {
    const user = await this.userService.getUserByEmail(loginUserDto.body.email);

    if (!user) {
      throw new Error('Invalid Credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginUserDto.body.password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid Credentials');
    }

    return this.#generateLoginResponse(user);
  }

  #generateLoginResponse(user: User) {
    const accessToken = jwt.sign({ sub: user.id }, process.env.JWT_ACCESS_TOKEN_SECRET!, {
      expiresIn: '10m',
    });

    const refreshToken = randomUUID();

    redis.set(`refresh-token:${refreshToken}`, user.id, 'EX', 60 * 60 * 24 * 7);

    return { accessToken, refreshToken, user };
  }

  async refreshToken(refreshToken: string) {
    const userId = await redis.get(`refresh-token:${refreshToken}`);

    if (!userId) {
      throw new Error('Invalid Refresh Token');
    }

    await redis.del(`refresh-token:${refreshToken}`);

    const user = await this.userService.getUserById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    return this.#generateLoginResponse(user);
  }

  async logout(refreshToken: string) {
    await redis.del(`refresh-token:${refreshToken}`);
  }
}
