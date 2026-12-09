import * as Keychain from 'react-native-keychain';

const TOKEN_SERVICE = 'alnhda-agent-token';

/**
 * On the phone the token lives in the Android Keystore, not in plain app storage.
 */
export async function readToken(): Promise<string | null> {
  const saved = await Keychain.getGenericPassword({ service: TOKEN_SERVICE });

  return saved ? saved.password : null;
}

export async function writeToken(token: string): Promise<void> {
  await Keychain.setGenericPassword('token', token, { service: TOKEN_SERVICE });
}

export async function clearToken(): Promise<void> {
  await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
}
