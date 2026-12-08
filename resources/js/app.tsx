import '../css/app.css';

import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { ChatPayload } from '@laravel/converse-react';
import { ApiError, fetchChat, fetchMe, forgetToken, type SignedInUser, signOut, storedToken } from './api';
import { ChatScreen } from './chat-screen';
import { LoginScreen } from './login-screen';

const root = document.getElementById('app')!;
const apiBase = root.dataset.api ?? '/api';

function App() {
    const [token, setToken] = useState<string | null>(() => storedToken());
    const [user, setUser] = useState<SignedInUser | null>(null);
    const [chat, setChat] = useState<ChatPayload | null>(null);
    const [error, setError] = useState<string | null>(null);

    const loadChat = useCallback(
        async (fresh = false) => {
            if (!token) {
                return;
            }

            try {
                setChat(null);
                const [me, payload] = await Promise.all([fetchMe(apiBase, token), fetchChat(apiBase, token, fresh)]);
                setUser(me.user);
                setChat(payload);
                setError(null);
            } catch (caught) {
                if (caught instanceof ApiError && caught.status === 401) {
                    forgetToken();
                    setToken(null);

                    return;
                }

                setError(caught instanceof Error ? caught.message : 'حدث خطأ غير متوقع.');
            }
        },
        [token],
    );

    useEffect(() => {
        void loadChat();
    }, [loadChat]);

    if (!token) {
        return <LoginScreen apiBase={apiBase} onSignedIn={(result) => setToken(result.token)} />;
    }

    if (error) {
        return (
            <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-red-600">{error}</p>
                <button className="rounded-xl bg-brand-500 px-4 py-2 font-bold text-white" onClick={() => void loadChat()}>
                    إعادة المحاولة
                </button>
            </main>
        );
    }

    if (!chat || !user) {
        return <main className="flex min-h-dvh items-center justify-center text-zinc-500">جارٍ التحميل…</main>;
    }

    return (
        <ChatScreen
            key={chat.threadId ?? 'new'}
            chat={chat}
            token={token}
            user={user}
            onNewConversation={() => void loadChat(true)}
            onSignOut={async () => {
                await signOut(apiBase, token);
                setToken(null);
                setChat(null);
            }}
        />
    );
}

createRoot(root).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
