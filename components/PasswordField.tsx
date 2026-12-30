'use client';

import { useState } from 'react';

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

export default function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  name,
  hint,
  minLength,
  placeholder,
}: Props) {
  const [show, setShow] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="pw">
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
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={`${show ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={show}
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </span>
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}
