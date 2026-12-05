'use client';

import { useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import publicApi from '@/lib/publicApi';
import AuthShell, { FormAlert, inputClass, labelClass, primaryButtonClass } from '@/components/AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSent('');
    setLoading(true);
    try {
      const res = await publicApi.post('/auth/forgot-password', { email: email.trim() });
      setSent(res.data?.message || 'If an account exists for that email, a reset link has been sent.');
    } catch (err: unknown) {
      setError(
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Could not send the reset link. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Account help" headline={<>Forgot your <span className="text-red-400">password?</span></>} tagline="Enter the email you registered with and we’ll send you a link to set a new password.">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Reset your password</h1>
        <p className="text-sm text-slate-600">The link expires after 30 minutes.</p>
      </div>
      <FormAlert type="error" message={error} />
      <FormAlert type="success" message={sent} />
      {!sent && (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className={labelClass}>Email address</label>
            <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={loading} aria-busy={loading} className={primaryButtonClass}>
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-slate-600">
        Remembered it?{' '}
        <Link href="/login" className="inline-flex min-h-11 items-center font-bold text-[#1E3A8A] hover:underline underline-offset-4">Back to login</Link>
      </p>
    </AuthShell>
  );
}
