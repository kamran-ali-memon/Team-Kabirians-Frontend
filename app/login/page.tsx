'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import api from '@/lib/api';
import AuthShell, { FormAlert, inputClass, labelClass, primaryButtonClass } from '@/components/AuthShell';
import PasswordField from '@/components/PasswordField';

// Only allow redirects to our own portal pages (prevents open redirects).
const safeRedirect = (value: string | null) =>
  value && value.startsWith('/portal/') && !value.startsWith('//') ? value : '/portal/dashboard';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { identifier: identifier.trim(), password });
      const token = res.data?.token;
      const rawUser = res.data?.user;

      if (res.data?.success !== false && token) {
        const user = { ...(rawUser || {}), role: rawUser?.role || 'team_head' };
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        localStorage.setItem('token', token);
        localStorage.setItem('role', user.role);
        localStorage.setItem('user', JSON.stringify(user));
        router.push(safeRedirect(new URLSearchParams(window.location.search).get('redirect')));
      } else {
        setErrorMessage(res.data?.message || 'Invalid email/phone or password. Please try again.');
      }
    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setErrorMessage(
          err.response?.data?.message ||
            (err.code === 'ECONNABORTED'
              ? 'The server took too long to respond. Please try again in a moment.'
              : !err.response
                ? 'Unable to connect to the server. Please check your internet connection and try again.'
                : 'Invalid email/phone or password. Please try again.')
        );
      } else {
        setErrorMessage('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Team Head Portal"
      headline={<>Together we build <span className="text-red-400">bigger dreams</span></>}
      tagline="Register your team, enter championships and follow your athletes’ results."
    >
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Team Head Login</h1>
        <p className="text-sm text-slate-600">Welcome back! Log in to manage your team.</p>
      </div>

      <FormAlert type="error" message={errorMessage} id="login-error" />

      <form onSubmit={handleLogin} className="space-y-4" aria-describedby={errorMessage ? 'login-error' : undefined}>
        <div className="space-y-1.5">
          <label htmlFor="identifier" className={labelClass}>Email address or phone number</label>
          <input
            id="identifier"
            name="username"
            type="text"
            required
            maxLength={254}
            autoComplete="username"
            inputMode="email"
            placeholder="you@example.com or 0300 1234567"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            aria-invalid={Boolean(errorMessage)}
            className={inputClass}
          />
        </div>

        <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />

        <div className="flex justify-end">
          <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4">
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading} aria-busy={loading} className={primaryButtonClass}>
          {loading ? (
            <>
              <span aria-hidden="true" className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Logging in…</span>
            </>
          ) : (
            <span>Log in</span>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="inline-flex min-h-11 items-center font-bold text-[#1E3A8A] hover:underline underline-offset-4">
          Register your team
        </Link>
      </p>
    </AuthShell>
  );
}
