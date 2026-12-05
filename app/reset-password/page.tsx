'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import publicApi from '@/lib/publicApi';
import AuthShell, { FormAlert, primaryButtonClass } from '@/components/AuthShell';
import PasswordField from '@/components/PasswordField';

const MIN_PASSWORD = 8;

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') || '';
    setToken(t);
    if (!t) setError('This reset link is invalid. Please request a new one.');
    // Remove the token from the address bar / browser history
    if (t) window.history.replaceState(null, '', '/reset-password');
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters long.`);
    if (password !== confirm) return setError('The two passwords do not match.');
    setLoading(true);
    try {
      const res = await publicApi.post('/auth/reset-password', { token, password });
      setDone(res.data?.message || 'Your password has been reset.');
    } catch (err: unknown) {
      setError(
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Could not reset your password. Please request a new link.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Account help" headline={<>Set a new <span className="text-red-400">password</span></>} tagline="Choose a strong password you don’t use on other websites.">
      <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Choose a new password</h1>
      <FormAlert type="error" message={error} />
      <FormAlert type="success" message={done} />
      {done ? (
        <Link href="/login" className={primaryButtonClass}>Go to login</Link>
      ) : (
        token && (
          <form onSubmit={submit} className="space-y-4">
            <PasswordField id="password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} />
            <PasswordField id="confirm" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={MIN_PASSWORD} />
            <button type="submit" disabled={loading} aria-busy={loading} className={primaryButtonClass}>
              {loading ? 'Saving…' : 'Save new password'}
            </button>
          </form>
        )
      )}
      {!token && (
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-bold text-[#1E3A8A] hover:underline underline-offset-4">Request a new link</Link>
      )}
    </AuthShell>
  );
}
