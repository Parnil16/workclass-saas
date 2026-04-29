export type UserRole = "ADMIN" | "EMPLOYEE";

export type AuthUser = {
  id: string;
  email: string;
  role?: UserRole;
};

export type AuthResponse = {
  accessToken: string;
  user: AuthUser;
};
