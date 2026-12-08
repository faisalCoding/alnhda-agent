import type { ChatPayload } from '@laravel/converse-react';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError, fetchChat, fetchMe, forgetToken, type SignedInUser, signOut, storedToken } from './src/api';
import { ChatScreen } from './src/ChatScreen';
import { LoginScreen } from './src/LoginScreen';
import { colors } from './src/theme';

type Session = { token: string; user: SignedInUser };

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [chat, setChat] = useState<ChatPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openChat = useCallback(async (current: Session, fresh = false) => {
    setError(null);
    setChat(null);

    try {
      setChat(await fetchChat(current.token, fresh));
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        await forgetToken();
        setSession(null);

        return;
      }

      setError(caught instanceof Error ? caught.message : 'تعذّر فتح المحادثة.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await storedToken();

        if (token) {
          const { user } = await fetchMe(token);
          const restored = { token, user };

          setSession(restored);
          await openChat(restored);
        }
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          await forgetToken();
        } else {
          setError(caught instanceof Error ? caught.message : 'تعذّر الاتصال بالخادم.');
        }
      } finally {
        setBooting(false);
      }
    })();
  }, [openChat]);

  async function leave() {
    if (session) {
      await signOut(session.token);
    }

    setSession(null);
    setChat(null);
  }

  let content;

  if (booting) {
    content = <Centered><ActivityIndicator color={colors.brand} size="large" /></Centered>;
  } else if (!session) {
    content = (
      <LoginScreen
        onSignedIn={(signedIn) => {
          setSession(signedIn);
          void openChat(signedIn);
        }}
      />
    );
  } else if (chat) {
    content = (
      <ChatScreen
        key={chat.threadId ?? 'new'}
        chat={chat}
        token={session.token}
        user={session.user}
        onNewConversation={() => void openChat(session, true)}
        onSignOut={() => void leave()}
      />
    );
  } else if (error) {
    content = (
      <Centered>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.button} onPress={() => void openChat(session)}>
          <Text style={styles.buttonText}>أعد المحاولة</Text>
        </Pressable>
      </Centered>
    );
  } else {
    content = <Centered><ActivityIndicator color={colors.brand} size="large" /></Centered>;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {content}
    </SafeAreaProvider>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.background },
  error: { color: colors.danger, textAlign: 'center' },
  button: { backgroundColor: colors.brand, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
  buttonText: { color: '#ffffff', fontWeight: '800' },
});
