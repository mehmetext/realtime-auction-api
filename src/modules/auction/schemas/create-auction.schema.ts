import z from 'zod';

export const createAuctionSchema = z
  .object({
    body: z.object({
      title: z.string('Invalid title').min(1, 'Title is required'),
      description: z.string('Invalid description').min(1, 'Description is required'),
      startPrice: z.number('Invalid start price').min(1, 'Start price is required'),
      startAt: z.coerce
        .date('Invalid start date')
        .min(new Date(), 'Start date must be in the future'),
      endAt: z.coerce.date('Invalid end date').min(new Date(), 'End date must be in the future'),
    }),
  })
  .refine((data) => data.body.startAt < data.body.endAt, {
    message: 'Start date must be before end date',
    path: ['body', 'startAt'],
  });

export type CreateAuctionDto = z.infer<typeof createAuctionSchema>;
