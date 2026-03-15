import Redis from 'ioredis';
import Redlock from 'redlock';
import { ENV } from '../../core/env';

export const redis = new Redis(ENV.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const redlock = new Redlock([redis as unknown as Redlock.CompatibleRedisClient], {
  driftFactor: 0.01,
  retryCount: 10,
  retryDelay: 200,
  retryJitter: 200,
});
