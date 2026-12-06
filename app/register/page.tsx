'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import api from '@/lib/api';
import AuthShell, { FormAlert, inputClass, labelClass, primaryButtonClass } from '@/components/AuthShell';
import PasswordField from '@/components/PasswordField';

const MIN_PASSWORD = 8;

export default function RegisterPage() {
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
          : 'Registration failed. Please check your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Team Head Portal"
      headline={<>Register your <span className="text-red-400">team</span></>}
      tagline="Create a Team Head account to enter athletes in Team Kabirians and Pakistan Taekwondo Lovers championships."
    >
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Create your account</h1>
        <p className="text-sm text-slate-600">All fields are required.</p>
      </div>

      <FormAlert type="error" message={errorMessage} />
      <FormAlert type="success" message={successMessage} />

      <form onSubmit={handleRegister} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="teamName" className={labelClass}>Team / club name</label>
          <input id="teamName" name="teamName" required maxLength={120} autoComplete="organization" placeholder="e.g. Shaheen Taekwondo Club" value={form.teamName} onChange={update} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="name" className={labelClass}>Head coach name</label>
          <input id="name" name="name" required maxLength={100} autoComplete="name" placeholder="e.g. Ali Raza" value={form.name} onChange={update} className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="coach@example.com" value={form.email} onChange={update} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="phone" className={labelClass}>Phone</label>
            <input id="phone" name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="0300 1234567" value={form.phone} onChange={update} className={inputClass} />
          </div>
        </div>
        <PasswordField id="password" name="password" label="Password" value={password} onChange={setPassword} autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} />
        <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" minLength={MIN_PASSWORD} />

        <label htmlFor="agree" className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
          <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-400 accent-[#C81E2C] cursor-pointer" />
          <span>
            I agree to the{' '}
            <Link href="/terms-of-service" className="font-semibold text-[#1E3A8A] underline underline-offset-2">Terms of Service</Link> and{' '}
            <Link href="/privacy" className="font-semibold text-[#1E3A8A] underline underline-offset-2">Privacy Policy</Link>, and I have permission to register my athletes (and their parents’ consent for minors).
          </span>
        </label>

        <button type="submit" disabled={loading} aria-busy={loading} className={primaryButtonClass}>
          {loading ? (
            <>
              <span aria-hidden="true" className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Creating account…</span>
            </>
          ) : (
            <span>Register team</span>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="inline-flex min-h-11 items-center font-bold text-[#1E3A8A] hover:underline underline-offset-4">Log in</Link>
      </p>
    </AuthShell>
  );
}
