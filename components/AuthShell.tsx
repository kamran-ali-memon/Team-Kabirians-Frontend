/** Shared layout for the login, register and password pages: words on the left, the form on the right. */
export default function AuthShell({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <div className="band blue">
      <div className="in two" style={{ alignItems: 'start' }}>
        <div className="t">
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>
        <div className="form panel">{children}</div>
      </div>
    </div>
  );
}

/** Accessible error / success banner, announced by screen readers. */
export function FormAlert({ type, message, id }: { type: 'error' | 'success'; message: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role={type === 'error' ? 'alert' : 'status'} className={type === 'error' ? 'msg bad' : 'msg'}>
      {message}
    </p>
  );
}

/** Text of a submit button, with a spinner while it works. */
export function SubmitButton({
  busy,
  busyText,
  children,
}: {
  busy: boolean;
  busyText: string;
  children: React.ReactNode;
}) {
  return (
    <button className="btn" type="submit" disabled={busy} aria-busy={busy}>
      {busy && <i className="spin" aria-hidden="true" />}
      {busy ? busyText : children}
    </button>
  );
}
