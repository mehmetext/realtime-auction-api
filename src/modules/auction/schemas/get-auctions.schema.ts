import z from 'zod';
import { AuctionStatus } from '../auction.entity';

export const getAuctionsSchema = z.object({
  query: z.object({
    status: z.enum(AuctionStatus).optional(),
  }),
});

export type GetAuctionsDto = z.infer<typeof getAuctionsSchema>;
