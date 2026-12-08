import { type ChatMessage, type ChatPayload, type PendingApproval, useChat, useChatComposer } from '@laravel/converse-react';
import { useEffect, useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authHeaders, type SignedInUser } from './api';
import { colors } from './theme';
import { plainText, toolLabel } from './toolLabels';

type Props = {
  chat: ChatPayload;
  token: string;
  user: SignedInUser;
  onNewConversation: () => void;
  onSignOut: () => void;
};

export function ChatScreen({ chat, token, user, onNewConversation, onSignOut }: Props) {
  const thread = useChat(chat, { headers: authHeaders(token) });
  const { draft, setDraft, submit } = useChatComposer(thread.store);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    list.current?.scrollToEnd({ animated: true });
  }, [thread.messages, thread.pendingApprovals]);

  const hasMessageError = thread.messages.some((message) => message.error);

  function send() {
    if (draft.trim() !== '' && !thread.streaming) {
      void submit();
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>مساعد كيان النهضة</Text>
          <Text style={styles.muted}>{user.name}</Text>
        </View>
        <View style={styles.row}>
          <Pressable style={styles.outlineButton} onPress={onNewConversation}>
            <Text style={styles.bold}>محادثة جديدة</Text>
          </Pressable>
          <Pressable style={styles.plainButton} onPress={onSignOut}>
            <Text style={styles.muted}>خروج</Text>
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <FlatList
          ref={list}
          style={styles.flex}
          contentContainerStyle={styles.list}
          data={thread.messages as ChatMessage[]}
          keyExtractor={(message) => message.key}
          renderItem={({ item }) => <MessageBubble message={item} />}
          ListEmptyComponent={
            <Text style={styles.empty}>
              اسألني عن زيارات الموقع أو طلبات التواصل، أو اطلب مقالًا أو جوابًا لسؤال شائع. أي تعديل على الموقع ينتظر موافقتك.
            </Text>
          }
          ListFooterComponent={
            <View style={styles.footer}>
              {hasMessageError && thread.can.retry && !thread.streaming && (
                <Pressable onPress={() => void thread.retry()}>
                  <Text style={styles.link}>أعد المحاولة</Text>
                </Pressable>
              )}

              {thread.pendingApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  decided={thread.decisions[approval.id] !== undefined}
                  onApprove={() => void thread.approve(approval.id)}
                  onReject={() => void thread.reject(approval.id)}
                />
              ))}

              {thread.error && !hasMessageError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{thread.error}</Text>
                  {thread.can.retry && (
                    <Pressable onPress={() => void thread.retry()}>
                      <Text style={styles.link}>أعد المحاولة</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          }
        />

        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="اكتب رسالتك…"
            placeholderTextColor={colors.muted}
            multiline
          />
          {thread.streaming ? (
            <Pressable style={styles.outlineButton} onPress={() => void thread.cancel()}>
              <Text style={styles.bold}>إيقاف</Text>
            </Pressable>
          ) : (
            <Pressable style={[styles.sendButton, draft.trim() === '' && styles.disabled]} onPress={send} disabled={draft.trim() === ''}>
              <Text style={styles.sendText}>إرسال</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user';

  return (
    <View style={[styles.message, mine ? styles.alignStart : styles.alignEnd]}>
      {message.toolCalls.map((call) => (
        <Text key={call.id} style={styles.chip}>
          {toolLabel(call.name)}
          {call.state === 'running' ? '…' : ''}
          {call.state === 'denied' ? ' (رُفض)' : ''}
          {call.state === 'error' ? ' (تعذّر)' : ''}
        </Text>
      ))}
      {message.content !== '' && (
        <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
          <Text selectable style={[styles.bubbleText, mine && styles.mineText]}>
            {plainText(message.content)}
          </Text>
        </View>
      )}
      {message.error && <Text style={styles.errorText}>تعذّر الرد على هذه الرسالة. حاول مرة أخرى بعد قليل.</Text>}
    </View>
  );
}

function ApprovalCard({ approval, decided, onApprove, onReject }: { approval: PendingApproval; decided: boolean; onApprove: () => void; onReject: () => void }) {
  return (
    <View style={styles.approval}>
      <Text style={styles.bold}>يحتاج موافقتك: {toolLabel(approval.tool)}</Text>
      <ScrollView style={styles.arguments} nestedScrollEnabled>
        <Text style={styles.code}>{JSON.stringify(approval.arguments, null, 2)}</Text>
      </ScrollView>
      <View style={styles.row}>
        <Pressable disabled={decided} onPress={onApprove} style={[styles.sendButton, decided && styles.disabled]}>
          <Text style={styles.sendText}>موافقة</Text>
        </Pressable>
        <Pressable disabled={decided} onPress={onReject} style={[styles.outlineButton, decided && styles.disabled]}>
          <Text style={styles.bold}>رفض</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  muted: { fontSize: 12, color: colors.muted },
  bold: { fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  outlineButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.card },
  plainButton: { paddingHorizontal: 8, paddingVertical: 8 },
  list: { flexGrow: 1, gap: 14, padding: 16 },
  empty: { margin: 'auto', marginTop: 80, maxWidth: 300, textAlign: 'center', color: colors.muted, lineHeight: 24 },
  footer: { gap: 12 },
  message: { gap: 6 },
  alignStart: { alignItems: 'flex-start' },
  alignEnd: { alignItems: 'flex-end' },
  chip: { backgroundColor: '#f4f4f5', color: colors.muted, fontSize: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  bubble: { maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.brand },
  theirs: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  bubbleText: { fontSize: 15, lineHeight: 26, color: colors.text, textAlign: 'right', writingDirection: 'rtl' },
  mineText: { color: '#ffffff' },
  link: { color: colors.brandDark, fontWeight: '700', textDecorationLine: 'underline' },
  errorBox: { backgroundColor: '#fef2f2', borderRadius: 12, padding: 12, gap: 6 },
  errorText: { color: colors.danger, fontSize: 13 },
  approval: { alignSelf: 'flex-end', width: '92%', backgroundColor: colors.warning, borderColor: colors.warningBorder, borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  arguments: { maxHeight: 200 },
  code: { fontFamily: Platform.OS === 'android' ? 'monospace' : 'Menlo', fontSize: 12, color: '#3f3f46', writingDirection: 'ltr', textAlign: 'left' },
  composer: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', padding: 10, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  input: {
    flex: 1,
    maxHeight: 140,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    textAlign: 'right',
  },
  sendButton: { backgroundColor: colors.brand, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11 },
  sendText: { color: '#ffffff', fontWeight: '800' },
  disabled: { opacity: 0.5 },
});
