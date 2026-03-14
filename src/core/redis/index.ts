import Redis from 'ioredis';
import { ENV } from '../../core/env';

export const redis = new Redis(ENV.REDIS_URL, {
  maxRetriesPerRequest: null,
});
