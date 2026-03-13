namespace Express {
  interface Request {
    user?: {
      id: string;
      role: UserRole;
    } | null;
  }
}
