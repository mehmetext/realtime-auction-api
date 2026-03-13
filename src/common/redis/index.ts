import Redis from 'ioredis';
import { ENV } from '../utils/env';

export const redis = new Redis(ENV.REDIS_URL, {
  keyPrefix: 'auction-app:',
});
