import z from 'zod';

export const placeBidSchema = z.object({
  body: z.object({
    amount: z.number('Invalid amount').min(1, 'Amount is required'),
  }),
  params: z.object({
    id: z.uuid('Invalid auction ID'),
  }),
});

export type PlaceBidDto = z.infer<typeof placeBidSchema>;
