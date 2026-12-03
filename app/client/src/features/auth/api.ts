import { api } from '@/api/client';

type UserDTO = {
  id: number;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  active: boolean;
  mustChangePassword: boolean;
};

export type LoginResponsePayload = {
  accessToken: string;
  refreshToken: string;
  user: UserDTO;
};

export async function login(email: string, password: string): Promise<LoginResponsePayload> {
  const { data } = await api.post<{ data: LoginResponsePayload }>('/auth/login', {
    email,
    password,
  });
  return data.data;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.post('/auth/change-password', { currentPassword, newPassword });
}

export async function forgotPassword(email: string): Promise<void> {
  await api.post('/auth/forgot-password', { email });
}

export async function verifyResetCode(email: string, code: string): Promise<void> {
  await api.post('/auth/verify-reset-code', { email, code });
}

export async function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  await api.post('/auth/reset-password', { email, code, newPassword });
}
