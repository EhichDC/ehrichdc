import type { ReactNode } from 'react';
import { Illustration } from '@/components/edc/illustrations';
import { Logo } from '@/components/edc/logo';
import { Card } from '@/components/ui/card';

/**
 * Karte für Anmelden, Passwort vergessen und neues Passwort. Breit geteilt: links Farblicht mit dem Zahnfarbring
 * als Erkennungszeichen, rechts das Formular. Schmal nur das Formular.
 */
export function AuthShell({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-full place-items-center p-6">
      <Card variant="glass" className="grid w-full max-w-[400px] overflow-hidden rounded-3xl p-0 shadow-float md:max-w-[880px] md:grid-cols-[minmax(0,1fr)_400px]">
        <div
          aria-hidden
          className="relative hidden flex-col justify-between gap-6 p-8 md:flex bg-[radial-gradient(90%_70%_at_20%_15%,color-mix(in_oklab,var(--area)_24%,transparent),transparent_70%),radial-gradient(70%_60%_at_90%_90%,color-mix(in_oklab,var(--area-dentists)_18%,transparent),transparent_70%),radial-gradient(50%_40%_at_85%_10%,color-mix(in_oklab,var(--area-coral)_12%,transparent),transparent_70%)]"
        >
          <Logo position="left" className="h-10 w-16 bg-[var(--logo-violet)] dark:bg-white" />
          <Illustration name="shade-fan" className="mx-auto w-full max-w-[340px]" />
          <div className="h-10" />
        </div>
        <div className="p-8 md:border-l md:border-[var(--surface-edge)] md:bg-[var(--surface-glass-hi)] md:px-10 md:py-12">
          <Logo position="left" className="mb-8 h-10 w-16 bg-[var(--logo-violet)] md:hidden dark:bg-white" />
          <h1 className="font-display text-[28px] font-semibold leading-9 tracking-[-0.01em]">{title}</h1>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
          {children}
        </div>
      </Card>
    </main>
  );
}
