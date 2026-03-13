import z from 'zod';

export const createAuctionSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().min(1, 'Description is required'),
    startPrice: z.number().min(1, 'Start price is required'),
    startAt: z.date().min(new Date(), 'Start date must be in the future'),
    endAt: z.date().min(new Date(), 'End date must be in the future'),
  }),
});

export type CreateAuctionDto = z.infer<typeof createAuctionSchema>;
