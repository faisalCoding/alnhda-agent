import {
    type ChatMessage,
    type ChatPayload,
    isAwaitingNextPart,
    type PendingApproval,
    renderStreamingMarkdown,
    useChat,
    useChatComposer,
} from '@laravel/converse-react';
import { type FormEvent, useEffect, useRef } from 'react';
import { authHeaders, type SignedInUser } from './api';
import { describeApproval, toolLabel } from './tool-labels';

type Props = {
    chat: ChatPayload;
    token: string;
    user: SignedInUser;
    onNewConversation: () => void;
    onSignOut: () => void;
};

const SUGGESTIONS = [
    'ما رخصة إعلان فيلا B؟',
    'اعرض الوحدات المتاحة وأسعارها',
    'كم زائرًا دخل الموقع هذا الأسبوع؟',
    'ما رخص الإعلان التي تنتهي قريبًا؟',
];

export function ChatScreen({ chat, token, user, onNewConversation, onSignOut }: Props) {
    const thread = useChat(chat, { headers: authHeaders(token), credentials: 'omit' });
    const { draft, setDraft, submit } = useChatComposer(thread.store);
    const bottom = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        bottom.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }, [thread.messages, thread.pendingApprovals.length]);

    useEffect(() => {
        const field = input.current;

        if (field) {
            field.style.height = 'auto';
            field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
        }
    }, [draft]);

    function send(event: FormEvent) {
        event.preventDefault();

        if (draft.trim() !== '' && !thread.streaming) {
            submit();
        }
    }

    const last = thread.messages.at(-1);
    const thinking = thread.streaming && (last === undefined || last.role === 'user' || isAwaitingNextPart(last));

    return (
        <main className="mx-auto flex h-dvh max-w-3xl flex-col">
            <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur">
                <div className="flex items-center gap-3">
                    <span className={`orb size-9 shrink-0 rounded-full ${thread.streaming ? 'orb-thinking' : ''}`} aria-hidden />
                    <div>
                        <h1 className="font-extrabold">مساعد كيان النهضة</h1>
                        <p className="text-xs text-zinc-500 transition-colors">{thread.streaming ? 'يعمل الآن…' : user.name}</p>
                    </div>
                </div>
                <div className="flex gap-2 text-sm">
                    <button
                        onClick={onNewConversation}
                        className="rounded-lg px-3 py-1.5 font-bold ring-1 ring-zinc-300 transition hover:bg-zinc-100 active:scale-95"
                    >
                        محادثة جديدة
                    </button>
                    <button onClick={onSignOut} className="rounded-lg px-3 py-1.5 text-zinc-500 transition hover:bg-zinc-100 active:scale-95">
                        خروج
                    </button>
                </div>
            </header>

            <section className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-6">
                {thread.messages.length === 0 && (
                    <div className="animate-rise-in m-auto flex max-w-md flex-col items-center gap-5 text-center">
                        <span className="orb orb-thinking size-16 rounded-full" aria-hidden />
                        <p className="text-zinc-600">
                            اسألني عن أي شيء في الموقع: المشاريع والوحدات ورخص الإعلان والزيارات والمقالات. أي تعديل ينتظر موافقتك.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {SUGGESTIONS.map((suggestion, index) => (
                                <button
                                    key={suggestion}
                                    onClick={() => submit(suggestion)}
                                    style={{ animationDelay: `${150 + index * 80}ms` }}
                                    className="animate-rise-in rounded-full bg-white px-4 py-2 text-sm ring-1 ring-zinc-200 transition hover:-translate-y-0.5 hover:ring-brand-500 hover:shadow-md active:scale-95"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {thread.messages.map((message) => (
                    <MessageBubble key={message.key} message={message} live={thread.streaming && message === last} />
                ))}

                {thinking && <TypingIndicator />}

                {thread.messages.some((message) => message.error) && thread.can.retry && !thread.streaming && (
                    <button className="animate-rise-in self-end text-sm font-bold text-brand-600 underline" onClick={() => void thread.retry()}>
                        أعد المحاولة
                    </button>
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

                {thread.error && !thread.messages.some((message) => message.error) && (
                    <p className="animate-rise-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                        {thread.error}{' '}
                        {thread.can.retry && (
                            <button className="font-bold underline" onClick={() => void thread.retry()}>
                                أعد المحاولة
                            </button>
                        )}
                    </p>
                )}

                <div ref={bottom} />
            </section>

            <form onSubmit={send} className="flex items-end gap-2 border-t border-zinc-200 bg-white p-3">
                <textarea
                    ref={input}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                            send(event);
                        }
                    }}
                    rows={1}
                    placeholder="اكتب رسالتك…"
                    className="flex-1 resize-none rounded-xl border border-zinc-300 px-4 py-2.5 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30"
                />
                {thread.streaming ? (
                    <button type="button" onClick={() => void thread.cancel()} className="h-11 rounded-xl px-4 font-bold ring-1 ring-zinc-300 transition active:scale-95">
                        إيقاف
                    </button>
                ) : (
                    <button
                        type="submit"
                        disabled={draft.trim() === ''}
                        className="h-11 rounded-xl bg-brand-500 px-5 font-extrabold text-white transition hover:bg-brand-600 active:scale-95 disabled:opacity-40"
                    >
                        إرسال
                    </button>
                )}
            </form>
        </main>
    );
}

function TypingIndicator() {
    return (
        <div className="animate-rise-in flex items-center gap-1.5 self-end rounded-2xl bg-white px-4 py-3 ring-1 ring-zinc-200" aria-label="يكتب">
            <span className="typing-dot size-2 rounded-full bg-brand-500" />
            <span className="typing-dot size-2 rounded-full bg-brand-500" />
            <span className="typing-dot size-2 rounded-full bg-brand-500" />
        </div>
    );
}

function MessageBubble({ message, live }: { message: ChatMessage; live: boolean }) {
    const mine = message.role === 'user';

    return (
        <article className={`animate-rise-in flex flex-col gap-2 ${mine ? 'items-start' : 'items-end'}`}>
            {message.toolCalls.map((call) => (
                <span
                    key={call.id}
                    className={`animate-rise-in inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ${
                        call.state === 'running' ? 'tool-chip-running bg-brand-500/10 text-brand-600' : 'bg-zinc-100 text-zinc-600'
                    }`}
                >
                    <span aria-hidden>{call.state === 'running' ? '⟳' : call.state === 'complete' ? '✓' : call.state === 'denied' ? '✕' : '•'}</span>
                    {toolLabel(call.name, call.arguments)}
                    {call.state === 'denied' && ' (رُفض)'}
                    {call.state === 'error' && ' (تعذّر)'}
                </span>
            ))}
            {message.content !== '' && (
                <div
                    className={`chat-markdown max-w-[85%] rounded-2xl px-4 py-3 leading-7 shadow-sm ${
                        mine ? 'rounded-ts-sm bg-brand-500 text-white' : 'rounded-te-sm bg-white ring-1 ring-zinc-200'
                    } ${live && !mine ? 'streaming-caret' : ''}`}
                    dangerouslySetInnerHTML={{ __html: renderStreamingMarkdown(message.content) }}
                />
            )}
            {message.error && <p className="text-sm text-red-600">تعذّر الرد على هذه الرسالة. حاول مرة أخرى بعد قليل.</p>}
        </article>
    );
}

function ApprovalCard({ approval, decided, onApprove, onReject }: { approval: PendingApproval; decided: boolean; onApprove: () => void; onReject: () => void }) {
    const { title, rows } = describeApproval(approval);

    return (
        <div className={`animate-pop-in w-full max-w-md self-end rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-300 ${decided ? 'opacity-60' : 'approval-glow'}`}>
            <p className="flex items-center gap-2 font-bold">
                <span aria-hidden>✋</span> يحتاج موافقتك: {title}
            </p>
            <dl className="mt-3 flex max-h-56 flex-col gap-1.5 overflow-auto text-sm">
                {rows.map(([field, value]) => (
                    <div key={field} className="grid grid-cols-[auto_1fr] gap-3 rounded-lg bg-white/70 px-3 py-1.5">
                        <dt className="font-mono text-xs text-zinc-500" dir="ltr">
                            {field}
                        </dt>
                        <dd dir="auto" className="break-words whitespace-pre-wrap text-zinc-800">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
            <div className="mt-3 flex gap-2">
                <button
                    disabled={decided}
                    onClick={onApprove}
                    className="rounded-lg bg-brand-500 px-4 py-1.5 font-bold text-white transition hover:bg-brand-600 active:scale-95 disabled:opacity-50"
                >
                    موافقة
                </button>
                <button disabled={decided} onClick={onReject} className="rounded-lg px-4 py-1.5 font-bold ring-1 ring-zinc-300 transition hover:bg-white active:scale-95 disabled:opacity-50">
                    رفض
                </button>
            </div>
        </div>
    );
}
