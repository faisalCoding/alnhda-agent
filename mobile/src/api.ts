import type { ChatPayload } from '@laravel/converse-react';
import { API_BASE, CHAT_CONNECTION, DEVICE_NAME } from './config';
import { clearToken, readToken, writeToken } from './tokenStore';

export type SignedInUser = { id: number; name: string; email: string };

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export function storedToken(): Promise<string | null> {
  return readToken();
}

function saveToken(token: string): Promise<void> {
  return writeToken(token);
}

export function forgetToken(): Promise<void> {
  return clearToken();
}

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, Accept: 'application/json' };
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...((init.headers as Record<string, string>) ?? {}),
      },
    });
  } catch {
    throw new ApiError('تعذّر الاتصال بالخادم. تأكد من الإنترنت.', 0);
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errors = body?.errors as Record<string, string[]> | undefined;
    const firstError = errors ? Object.values(errors)[0]?.[0] : undefined;

    throw new ApiError(firstError ?? body?.message ?? 'تعذّر الاتصال بالخادم.', response.status);
  }

  return body as T;
}

export async function signIn(email: string, password: string): Promise<{ token: string; user: SignedInUser }> {
  const result = await request<{ token: string; user: SignedInUser }>('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, device_name: DEVICE_NAME }),
  });

  await saveToken(result.token);

  return result;
}

export async function signOut(token: string): Promise<void> {
  await request('/logout', { method: 'POST' }, token).catch(() => undefined);
  await forgetToken();
}

export function fetchMe(token: string): Promise<{ user: SignedInUser }> {
  return request('/me', {}, token);
}

export function fetchChat(token: string, fresh = false): Promise<ChatPayload> {
  return request(`/chat/${CHAT_CONNECTION}${fresh ? '?new=1' : ''}`, {}, token);
}
