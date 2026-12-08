import { type ChatMessage, type ChatPayload, type PendingApproval, renderStreamingMarkdown, useChat, useChatComposer } from '@laravel/converse-react';
import { type FormEvent, useEffect, useRef } from 'react';
import { authHeaders, type SignedInUser } from './api';
import { toolLabel } from './tool-labels';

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
    const bottom = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottom.current?.scrollIntoView({ block: 'end' });
    }, [thread.messages]);

    function send(event: FormEvent) {
        event.preventDefault();

        if (draft.trim() !== '') {
            void submit();
        }
    }

    return (
        <main className="mx-auto flex h-dvh max-w-3xl flex-col">
            <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3">
                <div>
                    <h1 className="font-extrabold">مساعد كيان النهضة</h1>
                    <p className="text-xs text-zinc-500">{user.name}</p>
                </div>
                <div className="flex gap-2 text-sm">
                    <button onClick={onNewConversation} className="rounded-lg px-3 py-1.5 font-bold ring-1 ring-zinc-300 hover:bg-zinc-100">
                        محادثة جديدة
                    </button>
                    <button onClick={onSignOut} className="rounded-lg px-3 py-1.5 text-zinc-500 hover:bg-zinc-100">
                        خروج
                    </button>
                </div>
            </header>

            <section className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-6">
                {thread.messages.length === 0 && (
                    <p className="m-auto max-w-sm text-center text-zinc-500">
                        اسألني عن زيارات الموقع أو طلبات التواصل، أو اطلب مقالًا أو جوابًا لسؤال شائع. أي تعديل على الموقع ينتظر موافقتك.
                    </p>
                )}

                {thread.messages.map((message) => (
                    <MessageBubble key={message.key} message={message} />
                ))}

                {thread.messages.some((message) => message.error) && thread.can.retry && !thread.streaming && (
                    <button className="self-end text-sm font-bold text-brand-600 underline" onClick={() => void thread.retry()}>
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
                    <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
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

            <form onSubmit={send} className="flex gap-2 border-t border-zinc-200 bg-white p-3">
                <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                            send(event);
                        }
                    }}
                    rows={1}
                    placeholder="اكتب رسالتك…"
                    className="flex-1 resize-none rounded-xl border border-zinc-300 px-4 py-2.5 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30"
                />
                {thread.streaming ? (
                    <button type="button" onClick={() => void thread.cancel()} className="rounded-xl px-4 font-bold ring-1 ring-zinc-300">
                        إيقاف
                    </button>
                ) : (
                    <button type="submit" className="rounded-xl bg-brand-500 px-5 font-extrabold text-white hover:bg-brand-600">
                        إرسال
                    </button>
                )}
            </form>
        </main>
    );
}

function MessageBubble({ message }: { message: ChatMessage }) {
    const mine = message.role === 'user';

    return (
        <article className={`flex flex-col gap-2 ${mine ? 'items-start' : 'items-end'}`}>
            {message.toolCalls.map((call) => (
                <span key={call.id} className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-600">
                    {toolLabel(call.name)}
                    {call.state === 'running' && '…'}
                    {call.state === 'denied' && ' (رُفض)'}
                    {call.state === 'error' && ' (تعذّر)'}
                </span>
            ))}
            {message.content !== '' && (
                <div
                    className={`chat-markdown max-w-[85%] rounded-2xl px-4 py-3 leading-7 ${mine ? 'bg-brand-500 text-white' : 'bg-white ring-1 ring-zinc-200'}`}
                    dangerouslySetInnerHTML={{ __html: renderStreamingMarkdown(message.content) }}
                />
            )}
            {message.error && <p className="text-sm text-red-600">تعذّر الرد على هذه الرسالة. حاول مرة أخرى بعد قليل.</p>}
        </article>
    );
}

function ApprovalCard({ approval, decided, onApprove, onReject }: { approval: PendingApproval; decided: boolean; onApprove: () => void; onReject: () => void }) {
    return (
        <div className="self-end rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
            <p className="font-bold">يحتاج موافقتك: {toolLabel(approval.tool)}</p>
            <pre dir="auto" className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-zinc-700">
                {JSON.stringify(approval.arguments, null, 2)}
            </pre>
            <div className="mt-3 flex gap-2">
                <button disabled={decided} onClick={onApprove} className="rounded-lg bg-brand-500 px-4 py-1.5 font-bold text-white disabled:opacity-50">
                    موافقة
                </button>
                <button disabled={decided} onClick={onReject} className="rounded-lg px-4 py-1.5 font-bold ring-1 ring-zinc-300 disabled:opacity-50">
                    رفض
                </button>
            </div>
        </div>
    );
}
