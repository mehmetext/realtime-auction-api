import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

export const bidRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  message: {
    success: false,
    data: {
      message: 'Too many bids, please try again in 1 minute',
    },
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
});

export default rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    success: false,
    data: {
      message: 'Too many requests, please try again in 15 minutes',
    },
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
});
