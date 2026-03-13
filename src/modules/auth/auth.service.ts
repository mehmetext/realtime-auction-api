import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { redis } from '../../common/redis';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { UserService } from '../user/user.service';
import { LoginUserDto } from './dto/login-user.dto';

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
    return this.login({ email: createUserDto.email, password: createUserDto.password });
  }

  async login(loginUserDto: LoginUserDto) {
    const user = await this.userService.getUserByEmail(loginUserDto.email);

    if (!user) {
      throw new Error('Invalid Credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginUserDto.password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid Credentials');
    }

    const jti = randomUUID();

    const accessToken = jwt.sign({ userId: user.id, jti }, process.env.JWT_ACCESS_TOKEN_SECRET!, {
      expiresIn: '15m',
    });

    const refreshToken = randomUUID();

    redis.set(`refresh-token:${user.id}:${jti}`, refreshToken, 'EX', 60 * 60 * 24 * 7);

    return { accessToken, refreshToken, user };
  }
}
