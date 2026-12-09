const TOKEN_KEY = 'alnhda-agent-token';

/**
 * In the browser the token is kept in this site's local storage.
 */
export async function readToken(): Promise<string | null> {
  return window.localStorage.getItem(TOKEN_KEY);
}

export async function writeToken(token: string): Promise<void> {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  window.localStorage.removeItem(TOKEN_KEY);
}
