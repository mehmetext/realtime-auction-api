import z from 'zod';

export const loginUserSchema = z.object({
  body: z.object({
    email: z.email(),
    password: z.string('Invalid password').min(4, 'Password must be at least 4 characters long'),
  }),
});

export type LoginUserDto = z.infer<typeof loginUserSchema>;
