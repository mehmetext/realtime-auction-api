interface AuthUser {
  id: string;
  role: UserRole;
  email: string;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      id: string;
    }
  }
}

export {};
