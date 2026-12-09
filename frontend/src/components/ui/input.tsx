import * as React from 'react';
import { cn } from '@/lib/utils';

const field =
  'w-full px-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-shadow focus-visible:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent),0_0_0_4px_color-mix(in_oklab,var(--ring)_14%,transparent)] aria-invalid:shadow-[0_0_0_1px_var(--destructive),0_0_0_5px_color-mix(in_oklab,var(--destructive)_12%,transparent)] disabled:opacity-60';

/**
 * Für Felder, die nicht zum eigenen Login gehören (Adressen in Einstellungen, Passwort für andere Nutzer):
 * Browser und gängige Passwort-Manager sollen dort nichts vorschlagen oder eintragen.
 */
export const noAutofill = {
  autoComplete: 'off',
  'data-1p-ignore': '',
  'data-lpignore': 'true',
  'data-bwignore': '',
  'data-form-type': 'other',
} as const;

/** look="glass": Glasfeld für Werkzeugleisten (Listensuche) */
export function Input({ className, look = 'field', ...props }: React.ComponentProps<'input'> & { look?: 'field' | 'glass' }) {
  return <input data-slot="input" className={cn(look === 'glass' ? 'glass-field rounded-full' : 'well rounded-md', field, 'h-9', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn('well rounded-md', field, 'min-h-20 py-2 leading-5 resize-y', className)} {...props} />;
}

/** Input mit Icon links und optionalem Inhalt rechts (z.B. Tastenkürzel). */
export function InputGroup({
  icon,
  end,
  className,
  look,
  ...props
}: React.ComponentProps<'input'> & { icon?: React.ReactNode; end?: React.ReactNode; look?: 'field' | 'glass' }) {
  return (
    <div className={cn('relative flex items-center', className)}>
      {icon && <span className="pointer-events-none absolute left-3 z-10 text-muted-foreground [&_svg]:size-4">{icon}</span>}
      <Input look={look} className={cn(icon && 'pl-9', end && 'pr-16')} {...props} />
      {end && <span className="pointer-events-none absolute right-2 z-10 flex gap-1">{end}</span>}
    </div>
  );
}
