import Link from 'next/link';
import { isOpen, stateLabel, type PublicEvent } from '@/lib/site/events';

/** "Register now" while registration is open; otherwise says why not. */
export default function RegisterButton({
  event,
  onClick,
}: {
  event: PublicEvent;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  if (!isOpen(event))
    return (
      <button className="btn" type="button" disabled>
        {stateLabel(event)}
      </button>
    );
  return (
    <Link className="btn" href="/login" onClick={onClick}>
      Register now
    </Link>
  );
}
