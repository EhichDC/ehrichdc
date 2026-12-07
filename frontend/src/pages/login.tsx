import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { login } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FieldHint, Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { CurrentUser } from '@/api/types';
import { get } from '@/api/client';
import { Logo } from '@/components/edc/logo';

export function LoginPage() {
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password, remember);
      const me = await get<CurrentUser>('/api/whoami').catch(() => null);
      if (!me) {
        setError('E-Mail oder Passwort stimmt nicht. Nach fünf Versuchen ist die Anmeldung kurz gesperrt.');
        return;
      }
      qc.setQueryData(['whoami'], me);
    } catch {
      setError('Server nicht erreichbar – bitte gleich noch einmal versuchen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-full place-items-center p-6">
      <Card className="w-full max-w-[400px] p-8">
        <Logo position="left" className="mb-7 h-10 w-16 bg-[var(--logo-violet)] dark:bg-white" />
        <h1 className="text-[26px] font-[650] leading-8 tracking-[-0.02em]">Anmelden</h1>
        <p className="mt-1 text-muted-foreground">Kontakte, Termine und Labore von Padento.</p>

        <form onSubmit={submit} className="mt-7 grid gap-4" noValidate>
          <div>
            <Label htmlFor="email">E-Mail</Label>
            <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} autoFocus />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <Label htmlFor="password">Passwort</Label>
              <a href="/password/reset" className="text-[13px] text-primary-dark hover:underline">Passwort vergessen?</a>
            </div>
            <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
            {error && <FieldHint error role="alert">{error}</FieldHint>}
          </div>
          <label className="flex cursor-pointer items-center gap-3">
            <Switch checked={remember} onCheckedChange={setRemember} />
            <span>Auf diesem Rechner angemeldet bleiben</span>
          </label>
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy || !email || !password}>
            {busy && <Loader2 className="animate-spin" />}
            Anmelden
          </Button>
        </form>
      </Card>
    </main>
  );
}
