import { ArrowLeft, Eye } from 'lucide-react';
import { loginAsHref } from '@/lib/login-as';

/**
 * Hinweisleiste, solange ein Admin als anderer Nutzer angemeldet ist.
 * Der Rückweg läuft wie im alten Kopf über /fl mit der Admin-ID aus der Session.
 */
export function AdminReturnBar({ adminId, name, context }: { adminId: number; name: string; context: string }) {
  return (
    <div role="status" className="flex shrink-0 items-center gap-3 border-b border-highlight/30 bg-highlight-subtle px-4 py-1.5 text-sm text-highlight-ink">
      <Eye className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 truncate">
        Angemeldet als <strong className="font-semibold">{name}</strong>
        {context && context !== name && <span className="opacity-80"> · {context}</span>}
      </p>
      <a
        href={loginAsHref(adminId)}
        className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Zurück zur Administration
      </a>
    </div>
  );
}
