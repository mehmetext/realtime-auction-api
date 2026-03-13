import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { ConflictError, NotFoundError } from '../../common/errors';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './user.entity';

export class UserService {
  constructor(private readonly userRepository: Repository<User>) {}

  async createUser(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictError('User already exists');
    }

    const password = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      email: createUserDto.email,
      password,
    });

    return this.userRepository.save(user);
  }

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async updateUser(user: User): Promise<User> {
    const existingUser = await this.userRepository.findOne({ where: { id: user.id } });
    if (!existingUser) {
      throw new NotFoundError();
    }
    return this.userRepository.save(user);
  }

  async deleteUser(id: string): Promise<void> {
    const existingUser = await this.userRepository.findOne({ where: { id } });
    if (!existingUser) {
      throw new NotFoundError();
    }
    await this.userRepository.softDelete(id);
  }

  async getUsers(): Promise<User[]> {
    return this.userRepository.find();
  }

  async getUsersCount(): Promise<number> {
    return this.userRepository.count();
  }

  async getUsersWithPagination(page: number, limit: number): Promise<User[]> {
    return this.userRepository.find({
      skip: (page - 1) * limit,
      take: limit,
    });
  }
}
