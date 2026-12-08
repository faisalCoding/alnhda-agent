import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { signIn, type SignedInUser } from './api';
import { colors } from './theme';

type Props = { onSignedIn: (result: { token: string; user: SignedInUser }) => void };

export function LoginScreen({ onSignedIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);

    try {
      onSignedIn(await signIn(email.trim(), password));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'تعذّر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.card}>
        <Text style={styles.title}>مساعد كيان النهضة</Text>
        <Text style={styles.subtitle}>سجّل دخولك لإدارة الموقع بالمحادثة.</Text>

        <Text style={styles.label}>البريد الإلكتروني</Text>
        <TextInput
          style={[styles.input, styles.ltr]}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <Text style={styles.label}>كلمة المرور</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable style={[styles.button, busy && styles.disabled]} onPress={submit} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>دخول</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 24, gap: 8, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'left' },
  subtitle: { fontSize: 14, color: colors.muted, marginBottom: 12, textAlign: 'left' },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 8, textAlign: 'left' },
  input: { borderWidth: 1, borderColor: '#d4d4d8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: colors.text, textAlign: 'right' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  error: { color: colors.danger, marginTop: 8, textAlign: 'left' },
  button: { backgroundColor: colors.brand, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
