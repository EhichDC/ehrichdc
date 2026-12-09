import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { get, requestPasswordReset, resetPassword } from '@/api/client';
import type { CurrentUser } from '@/api/types';
import { AuthShell } from '@/components/app/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldHint, Label } from '@/components/ui/label';

const BackToLogin = () => (
  <Link to="/" className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-primary-dark hover:underline">
    <ArrowLeft className="size-3.5" /> Zurück zur Anmeldung
  </Link>
);

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await requestPasswordReset(email.trim());
      if (r.ok) setSent(true);
      else setError('Bitte eine gültige E-Mail-Adresse eingeben.');
    } catch {
      setError('Server nicht erreichbar – bitte gleich noch einmal versuchen.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <AuthShell title="E-Mail ist unterwegs">
        <div className="mt-5 flex gap-3 rounded-md bg-primary/8 p-4">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <p>
            Falls zu <b className="font-medium">{email.trim()}</b> ein Zugang besteht, bekommen Sie gleich einen Link zum Zurücksetzen. Schauen Sie
            auch im Spam-Ordner nach.
          </p>
        </div>
        <BackToLogin />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Passwort vergessen" description="Wir schicken Ihnen einen Link, mit dem Sie ein neues Passwort setzen.">
      <form onSubmit={submit} className="mt-7 grid gap-4" noValidate>
        <div>
          <Label htmlFor="email">E-Mail</Label>
          <Input id="email" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
          {error && (
            <FieldHint error role="alert">
              {error}
            </FieldHint>
          )}
        </div>
        <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy || !email.trim()}>
          {busy && <Loader2 className="animate-spin" />}
          Link anfordern
        </Button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}

/** Ziel des Links aus der Mail. Erwartet `/passwort-neu/:token?email=…`. */
export function ResetPasswordPage() {
  const qc = useQueryClient();
  const { token = '' } = useParams();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const tooShort = password.length > 0 && password.length < 6;
  const mismatch = confirm.length > 0 && confirm !== password;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6 || password !== confirm) return;
    setBusy(true);
    setErrors({});
    try {
      const r = await resetPassword({ token, email: email.trim(), password, password_confirmation: confirm });
      if (r.errors) {
        setErrors(r.errors);
        return;
      }
      // Laravel meldet nach erfolgreichem Zurücksetzen direkt an; sonst war der Link ungültig.
      const me = await get<CurrentUser>('/api/whoami').catch(() => null);
      if (me) qc.setQueryData(['whoami'], me);
      else setErrors({ token: 'Der Link ist abgelaufen oder passt nicht zur E-Mail-Adresse. Fordern Sie bitte einen neuen an.' });
    } catch {
      setErrors({ token: 'Server nicht erreichbar – bitte gleich noch einmal versuchen.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Neues Passwort" description="Mindestens sechs Zeichen.">
      <form onSubmit={submit} className="mt-7 grid gap-4" noValidate>
        <div>
          <Label htmlFor="email">E-Mail</Label>
          <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
          {errors.email && <FieldHint error>Bitte die E-Mail-Adresse Ihres Zugangs eingeben.</FieldHint>}
        </div>
        <div>
          <Label htmlFor="password">Neues Passwort</Label>
          <Input id="password" type="password" autoComplete="new-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={tooShort} />
          {tooShort && <FieldHint error>Noch {6 - password.length} Zeichen.</FieldHint>}
        </div>
        <div>
          <Label htmlFor="confirm">Passwort wiederholen</Label>
          <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={mismatch} />
          {mismatch && <FieldHint error>Die Passwörter stimmen nicht überein.</FieldHint>}
        </div>
        {(errors.token || errors.password) && (
          <FieldHint error role="alert">
            {errors.token ?? 'Das Passwort erfüllt die Anforderungen nicht.'}
          </FieldHint>
        )}
        <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy || !email.trim() || password.length < 6 || password !== confirm}>
          {busy && <Loader2 className="animate-spin" />}
          Passwort speichern
        </Button>
      </form>
      {errors.token && (
        <Link to="/passwort-vergessen" className="mt-4 inline-block text-[13px] text-primary-dark hover:underline">
          Neuen Link anfordern
        </Link>
      )}
      <div>
        <BackToLogin />
      </div>
    </AuthShell>
  );
}
