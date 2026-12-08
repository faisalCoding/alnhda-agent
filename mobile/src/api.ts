import type { ChatPayload } from '@laravel/converse-react';
import * as Keychain from 'react-native-keychain';
import { API_BASE } from './config';

const TOKEN_SERVICE = 'alnhda-agent-token';

export type SignedInUser = { id: number; name: string; email: string };

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

/**
 * The token lives in the Android Keystore, not in plain app storage.
 */
export async function storedToken(): Promise<string | null> {
  const saved = await Keychain.getGenericPassword({ service: TOKEN_SERVICE });

  return saved ? saved.password : null;
}

async function saveToken(token: string): Promise<void> {
  await Keychain.setGenericPassword('token', token, { service: TOKEN_SERVICE });
}

export async function forgetToken(): Promise<void> {
  await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
}

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}`, Accept: 'application/json' };
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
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
    body: JSON.stringify({ email, password, device_name: 'android' }),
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
  return request(`/chat/mobile${fresh ? '?new=1' : ''}`, {}, token);
}
