import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ENV } from '../../core/env';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: ENV.DATABASE_URL,
  synchronize: ENV.NODE_ENV === 'development',
  logging: ENV.NODE_ENV === 'development',
  entities: [__dirname + '/../../modules/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/**/*{.ts,.js}'],
});
