import { type ChatMessage, type ChatPayload, isAwaitingNextPart, type PendingApproval, useChat, useChatComposer } from '@laravel/converse-react';
import { useEffect, useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authHeaders, type SignedInUser } from './api';
import { Orb, PopIn, Pulse, RiseIn, TypingDots } from './motion';
import { colors } from './theme';
import { describeApproval, plainText, toolLabel } from './toolLabels';

const SUGGESTIONS = [
  'ما رخصة إعلان فيلا B؟',
  'اعرض الوحدات المتاحة وأسعارها',
  'كم زائرًا دخل الموقع هذا الأسبوع؟',
  'ما رخص الإعلان التي تنتهي قريبًا؟',
];

type Props = {
  chat: ChatPayload;
  token: string;
  user: SignedInUser;
  onNewConversation: () => void;
  onSignOut: () => void;
};

export function ChatScreen({ chat, token, user, onNewConversation, onSignOut }: Props) {
  const thread = useChat(chat, { headers: authHeaders(token), credentials: 'omit' });
  const { draft, setDraft, submit } = useChatComposer(thread.store);
  const list = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    list.current?.scrollToEnd({ animated: true });
  }, [thread.messages, thread.pendingApprovals]);

  const hasMessageError = thread.messages.some((message) => message.error);
  const last = thread.messages.at(-1);
  const thinking = thread.streaming && (last === undefined || last.role === 'user' || isAwaitingNextPart(last));

  function send() {
    if (draft.trim() !== '' && !thread.streaming) {
      void submit();
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.row}>
          <Orb active={thread.streaming} />
          <View>
            <Text style={styles.title}>مساعد كيان النهضة</Text>
            <Text style={styles.muted}>{thread.streaming ? 'يعمل الآن…' : user.name}</Text>
          </View>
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
            <RiseIn style={styles.emptyBox}>
              <Orb size={64} active />
              <Text style={styles.empty}>
                اسألني عن أي شيء في الموقع: المشاريع والوحدات ورخص الإعلان والزيارات والمقالات. أي تعديل ينتظر موافقتك.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((suggestion, index) => (
                  <RiseIn key={suggestion} delay={150 + index * 80}>
                    <Pressable style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]} onPress={() => submit(suggestion)}>
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </Pressable>
                  </RiseIn>
                ))}
              </View>
            </RiseIn>
          }
          ListFooterComponent={
            <View style={styles.footer}>
              {thinking && (
                <RiseIn>
                  <TypingDots />
                </RiseIn>
              )}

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
            <Pressable style={({ pressed }) => [styles.sendButton, draft.trim() === '' && styles.disabled, pressed && styles.pressed]} onPress={send} disabled={draft.trim() === ''}>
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
    <RiseIn style={[styles.message, mine ? styles.alignStart : styles.alignEnd]}>
      {message.toolCalls.map((call) => (
        <Pulse key={call.id} active={call.state === 'running'}>
          <Text style={[styles.chip, call.state === 'running' && styles.chipRunning]}>
            {call.state === 'running' ? '⟳ ' : call.state === 'complete' ? '✓ ' : call.state === 'denied' ? '✕ ' : '• '}
            {toolLabel(call.name, call.arguments)}
            {call.state === 'denied' ? ' (رُفض)' : ''}
            {call.state === 'error' ? ' (تعذّر)' : ''}
          </Text>
        </Pulse>
      ))}
      {message.content !== '' && (
        <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
          <Text selectable style={[styles.bubbleText, mine && styles.mineText]}>
            {plainText(message.content)}
          </Text>
        </View>
      )}
      {message.error && <Text style={styles.errorText}>تعذّر الرد على هذه الرسالة. حاول مرة أخرى بعد قليل.</Text>}
    </RiseIn>
  );
}

function ApprovalCard({ approval, decided, onApprove, onReject }: { approval: PendingApproval; decided: boolean; onApprove: () => void; onReject: () => void }) {
  const { title, rows, deletes } = describeApproval(approval);

  return (
    <PopIn style={[styles.approval, deletes && styles.approvalDanger, decided && styles.decided]}>
      <Text style={styles.bold}>{deletes ? '⚠️ حذف يحتاج موافقتك' : '✋ يحتاج موافقتك'}: {title}</Text>
      {deletes && <Text style={styles.dangerNote}>تُحفظ نسخة ويمكن التراجع عنه لاحقًا.</Text>}
      <ScrollView style={styles.arguments} nestedScrollEnabled>
        {rows.map(([field, value]) => (
          <View key={field} style={styles.argumentRow}>
            <Text style={styles.code}>{field}</Text>
            <Text style={styles.argumentValue}>{value}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.row}>
        <Pressable disabled={decided} onPress={onApprove} style={({ pressed }) => [styles.sendButton, deletes && styles.dangerButton, decided && styles.disabled, pressed && styles.pressed]}>
          <Text style={styles.sendText}>{deletes ? 'احذف' : 'موافقة'}</Text>
        </Pressable>
        <Pressable disabled={decided} onPress={onReject} style={[styles.outlineButton, decided && styles.disabled]}>
          <Text style={styles.bold}>رفض</Text>
        </Pressable>
      </View>
    </PopIn>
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
  emptyBox: { alignItems: 'center', gap: 18, marginTop: 60, paddingHorizontal: 8 },
  empty: { maxWidth: 320, textAlign: 'center', color: colors.muted, lineHeight: 24 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  suggestion: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  suggestionText: { color: colors.text, fontSize: 14 },
  pressed: { transform: [{ scale: 0.96 }], opacity: 0.85 },
  chipRunning: { backgroundColor: '#e6f5f2', color: colors.brandDark },
  decided: { opacity: 0.6 },
  approvalDanger: { backgroundColor: '#fef2f2', borderColor: '#fca5a5' },
  dangerButton: { backgroundColor: colors.danger },
  dangerNote: { color: colors.danger, fontSize: 12 },
  argumentRow: { backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 6, gap: 2 },
  argumentValue: { color: colors.text, fontSize: 14, textAlign: 'right', writingDirection: 'rtl' },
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
