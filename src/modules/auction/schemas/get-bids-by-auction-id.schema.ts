import z from 'zod';

export const getBidsByAuctionIdSchema = z.object({
  params: z.object({
    id: z.uuid('Invalid auction ID'),
  }),
  query: z.object({
    page: z.coerce.number('Invalid page').min(1).default(1),
  }),
});

export type GetBidsByAuctionIdDto = z.infer<typeof getBidsByAuctionIdSchema>;
