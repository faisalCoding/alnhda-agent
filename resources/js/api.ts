import type { ChatPayload } from '@laravel/converse-react';

const TOKEN_KEY = 'alnhda-agent-token';

export type SignedInUser = { id: number; name: string; email: string };

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
    ) {
        super(message);
    }
}

export function storedToken(): string | null {
    return window.localStorage.getItem(TOKEN_KEY);
}

export function forgetToken(): void {
    window.localStorage.removeItem(TOKEN_KEY);
}

export function authHeaders(token: string): Record<string, string> {
    return { Authorization: `Bearer ${token}`, Accept: 'application/json' };
}

async function request<T>(base: string, path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
    const response = await fetch(`${base}${path}`, {
        ...init,
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(init.headers ?? {}),
        },
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        const firstError = body?.errors ? (Object.values(body.errors)[0] as string[])[0] : null;

        throw new ApiError(firstError ?? body?.message ?? 'تعذّر الاتصال بالخادم.', response.status);
    }

    return body as T;
}

export async function signIn(base: string, email: string, password: string): Promise<{ token: string; user: SignedInUser }> {
    const result = await request<{ token: string; user: SignedInUser }>(base, '/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, device_name: 'web' }),
    });

    window.localStorage.setItem(TOKEN_KEY, result.token);

    return result;
}

export async function signOut(base: string, token: string): Promise<void> {
    await request(base, '/logout', { method: 'POST' }, token).catch(() => undefined);
    forgetToken();
}

export function fetchMe(base: string, token: string): Promise<{ user: SignedInUser }> {
    return request(base, '/me', {}, token);
}

export function fetchChat(base: string, token: string, fresh = false): Promise<ChatPayload> {
    return request(base, `/chat/web${fresh ? '?new=1' : ''}`, {}, token);
}
