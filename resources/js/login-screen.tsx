import { type FormEvent, useState } from 'react';
import { signIn, type SignedInUser } from './api';

export function LoginScreen({ apiBase, onSignedIn }: { apiBase: string; onSignedIn: (result: { token: string; user: SignedInUser }) => void }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError(null);

        try {
            onSignedIn(await signIn(apiBase, email.trim(), password));
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'تعذّر تسجيل الدخول.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="flex min-h-dvh items-center justify-center p-6">
            <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
                <div>
                    <h1 className="text-xl font-extrabold">مساعد كيان النهضة</h1>
                    <p className="mt-1 text-sm text-zinc-500">سجّل دخولك لإدارة الموقع بالمحادثة.</p>
                </div>

                <label className="flex flex-col gap-1.5 text-sm font-bold">
                    البريد الإلكتروني
                    <input
                        type="email"
                        required
                        autoComplete="email"
                        dir="ltr"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className="rounded-xl border border-zinc-300 px-4 py-2.5 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30"
                    />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-bold">
                    كلمة المرور
                    <input
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="rounded-xl border border-zinc-300 px-4 py-2.5 font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30"
                    />
                </label>

                {error && <p className="text-sm font-medium text-red-600">{error}</p>}

                <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-brand-500 px-4 py-3 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-60"
                >
                    {busy ? 'جارٍ الدخول…' : 'دخول'}
                </button>
            </form>
        </main>
    );
}
