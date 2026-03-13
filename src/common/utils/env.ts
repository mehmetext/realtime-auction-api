import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']),
  PORT: z.string().min(1, 'PORT is not set'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is not set'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is not set'),
  JWT_ACCESS_TOKEN_SECRET: z.string().min(1, 'JWT_ACCESS_TOKEN_SECRET is not set'),
});

export type Env = z.infer<typeof envSchema>;

export const ENV: Env = envSchema.parse(process.env);
