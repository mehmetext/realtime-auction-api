import z from 'zod';

export const getAuctionSchema = z.object({
  params: z.object({
    id: z.uuid('Invalid auction ID'),
  }),
});

export type GetAuctionDto = z.infer<typeof getAuctionSchema>;
