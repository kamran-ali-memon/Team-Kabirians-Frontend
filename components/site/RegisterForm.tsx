'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import api from '@/lib/api';
import AuthShell, { FormAlert, SubmitButton } from '@/components/AuthShell';
import PasswordField from '@/components/PasswordField';

const MIN_PASSWORD = 8;

export default function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ teamName: '', name: '', email: '', phone: '' });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const update = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (password.length < MIN_PASSWORD) {
      setErrorMessage(`Password must be at least ${MIN_PASSWORD} characters long.`);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('The two passwords do not match.');
      return;
    }
    if (!agreed) {
      setErrorMessage('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        name: form.name.trim(),
        teamName: form.teamName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password,
      });

      if (res.data?.success && res.data.token) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        localStorage.setItem('token', res.data.token);
        if (res.data.user) {
          localStorage.setItem('user', JSON.stringify(res.data.user));
          localStorage.setItem('role', res.data.user.role || 'team_head');
        }
        setSuccessMessage('Account created! Taking you to your portal…');
        setTimeout(() => router.push('/portal/dashboard'), 1000);
      } else {
        setErrorMessage(res.data?.message || 'Registration failed. Please check your details and try again.');
      }
    } catch (err: unknown) {
      setErrorMessage(
        axios.isAxiosError<{ message?: string }>(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Registration failed. Please check your details and try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Register your team"
      lead="One Team Head account lets you register athletes, upload payment slips and submit competition videos."
    >
      <p>All fields are required.</p>
      <form onSubmit={handleRegister}>
        <label htmlFor="teamName">
          Team / club name
          <input
            id="teamName"
            name="teamName"
            required
            maxLength={120}
            autoComplete="organization"
            placeholder="e.g. Shaheen Taekwondo Club"
            value={form.teamName}
            onChange={update}
          />
        </label>
        <label htmlFor="name">
          Head coach name
          <input
            id="name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            placeholder="e.g. Ali Raza"
            value={form.name}
            onChange={update}
          />
        </label>
        <div className="pair">
          <label htmlFor="email">
            Email
            <input
              id="email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              placeholder="coach@example.com"
              value={form.email}
              onChange={update}
            />
          </label>
          <label htmlFor="phone">
            Phone
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              maxLength={30}
              autoComplete="tel"
              placeholder="0300 1234567"
              value={form.phone}
              onChange={update}
            />
          </label>
        </div>
        <div className="pair">
          <PasswordField
            id="password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            hint={`At least ${MIN_PASSWORD} characters.`}
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
          />
        </div>
        <label className="ck" htmlFor="agree">
          <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
          <span>
            I agree to the <Link href="/terms-of-service">Terms of Service</Link> and{' '}
            <Link href="/privacy">Privacy Policy</Link>, and I have permission to register my athletes (and their
            parents’ consent for minors).
          </span>
        </label>
        {/* beside the button, where it is seen on a long form */}
        <FormAlert type="error" message={errorMessage} />
        <FormAlert type="success" message={successMessage} />
        <SubmitButton busy={loading} busyText="Creating account…">
          Register team
        </SubmitButton>
      </form>
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}
