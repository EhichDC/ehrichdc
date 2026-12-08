import type { ReactNode } from 'react';
import { Logo } from '@/components/edc/logo';
import { Card } from '@/components/ui/card';

/** Karte für Anmelden, Passwort vergessen und neues Passwort. */
export function AuthShell({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-full place-items-center p-6">
      <Card variant="glass" className="w-full max-w-[400px] rounded-2xl p-8 shadow-float">
        <Logo position="left" className="mb-8 h-10 w-16 bg-[var(--logo-violet)] dark:bg-white" />
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        {children}
      </Card>
    </main>
  );
}
