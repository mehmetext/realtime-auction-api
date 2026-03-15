import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

export const bidRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  message: {
    message: 'Too many bids, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
});

export default rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  message: {
    message: 'Too many requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
});
