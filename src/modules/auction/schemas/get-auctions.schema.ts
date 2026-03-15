import z from 'zod';
import { AuctionStatus } from '../auction.entity';

export const getAuctionsSchema = z.object({
  query: z.object({
    status: z.enum(AuctionStatus, 'Invalid status').optional(),
    page: z.coerce.number('Invalid page').min(1).default(1),
  }),
});

export type GetAuctionsDto = z.infer<typeof getAuctionsSchema>;
