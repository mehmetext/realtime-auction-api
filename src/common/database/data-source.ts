import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: [__dirname + '/../../modules/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/**/*{.ts,.js}'],
});
