'use client';

import { useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import publicApi from '@/lib/publicApi';
import AuthShell, { FormAlert, SubmitButton } from '@/components/AuthShell';

export default function ForgotPasswordForm() {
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
          : 'Could not send the reset link. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      lead="Enter the email you registered with and we’ll send you a link to set a new password. The link expires after 30 minutes."
    >
      <FormAlert type="error" message={error} />
      <FormAlert type="success" message={sent} />
      {!sent && (
        <form onSubmit={submit}>
          <label htmlFor="email">
            Email address
            <input
              id="email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <SubmitButton busy={loading} busyText="Sending…">
            Send reset link
          </SubmitButton>
        </form>
      )}
      <p>
        Remembered it? <Link href="/login">Back to login</Link>
      </p>
    </AuthShell>
  );
}
