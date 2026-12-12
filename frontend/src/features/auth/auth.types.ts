export interface User {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
}
export interface CurrentUser { userId: string; email: string }

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest extends LoginRequest {
  firstName: string;
  lastName: string;
}

export interface AuthenticationResponse extends User {
  token: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}
