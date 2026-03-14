import z from 'zod';
import { AuctionStatus } from '../auction.entity';

export const updateAuctionSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').optional(),
    description: z.string().min(1, 'Description is required').optional(),
    startPrice: z.number().min(1, 'Start price is required').optional(),
    startAt: z.date().min(new Date(), 'Start date must be in the future').optional(),
    endAt: z.date().min(new Date(), 'End date must be in the future').optional(),
    status: z.enum(AuctionStatus).optional(),
  }),
});

export type UpdateAuctionDto = z.infer<typeof updateAuctionSchema>;
