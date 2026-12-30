'use client';

import { useState } from 'react';
import axios from 'axios';
import publicApi from '@/lib/publicApi';

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    setSending(true);
    try {
      await publicApi.post('/leads/contact', values);
      setSent(true);
    } catch (err: unknown) {
      setError(
        (axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message) ||
          'Your message could not be sent. Please try again.',
      );
    } finally {
      setSending(false);
    }
  }

  if (sent)
    return (
      <div className="form panel" role="status">
        <h2 style={{ fontSize: '2.4rem' }}>Message received</h2>
        <p>Thank you for contacting Team Kabirians. We’ll be in touch.</p>
        <button className="btn b" type="button" onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );

  return (
    <form className="form panel" onSubmit={submit}>
      <div className="pair">
        <label htmlFor="c-name">
          Name
          <input id="c-name" name="name" required maxLength={100} autoComplete="name" />
        </label>
        <label htmlFor="c-email">
          Email
          <input id="c-email" name="email" type="email" required maxLength={254} autoComplete="email" />
        </label>
      </div>
      <label htmlFor="c-subject">
        Subject
        <input id="c-subject" name="subject" required maxLength={160} />
      </label>
      <label htmlFor="c-message">
        Message
        <textarea id="c-message" name="message" rows={6} required minLength={5} maxLength={5000} />
      </label>
      {error && (
        <p className="msg bad" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={sending} aria-busy={sending}>
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
