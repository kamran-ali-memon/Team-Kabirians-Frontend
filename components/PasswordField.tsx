'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { inputClass, labelClass } from '@/components/AuthShell';

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  name?: string;
  hint?: string;
  minLength?: number;
  placeholder?: string;
};

export default function PasswordField({ id, label, value, onChange, autoComplete, name, hint, minLength, placeholder }: Props) {
  const [show, setShow] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name || id}
          type={show ? 'text' : 'password'}
          required
          minLength={minLength}
          maxLength={128}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-describedby={hintId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          className="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          {show ? <EyeOff aria-hidden="true" className="w-4 h-4" /> : <Eye aria-hidden="true" className="w-4 h-4" />}
        </button>
      </div>
      {hint && <p id={hintId} className="text-xs text-slate-600">{hint}</p>}
    </div>
  );
}
