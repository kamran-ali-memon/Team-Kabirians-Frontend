'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import api from '@/lib/api';
import AuthShell, { FormAlert, SubmitButton } from '@/components/AuthShell';
import PasswordField from '@/components/PasswordField';

// Only allow redirects to our own portal pages (prevents open redirects).
const safeRedirect = (value: string | null) =>
  value && value.startsWith('/portal/') && !value.startsWith('//') ? value : '/portal/dashboard';

export default function LoginForm() {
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
                : 'Invalid email/phone or password. Please try again.'),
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
      title="Team Head login"
      lead="Welcome back. Log in to manage your athletes, registrations and video submissions."
    >
      <FormAlert type="error" message={errorMessage} id="login-error" />
      <form onSubmit={handleLogin} aria-describedby={errorMessage ? 'login-error' : undefined}>
        <label htmlFor="identifier">
          Email address or phone number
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
          />
        </label>
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <Link className="aside" href="/forgot-password">
          Forgot password?
        </Link>
        <SubmitButton busy={loading} busyText="Logging in…">
          Log in
        </SubmitButton>
      </form>
      <p>
        Don’t have an account? <Link href="/register">Register your team</Link>
      </p>
    </AuthShell>
  );
}
