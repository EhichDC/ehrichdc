import * as React from 'react';
import { cn } from '@/lib/utils';
import { FieldHint, Label } from './label';

/**
 * Beschriftetes Feld mit Hinweis oder Fehler. Verknüpft Label, Hinweis und
 * aria-invalid automatisch mit dem einen Kind-Element.
 */
export function FormField({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  children: React.ReactElement<Record<string, unknown>>;
}) {
  const auto = React.useId();
  const id = (children.props.id as string | undefined) ?? auto;
  const hintId = `${id}-hint`;
  const msg = error || hint;
  return (
    <div className={cn('min-w-0', className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-muted-foreground" aria-hidden>*</span>}
      </Label>
      {React.cloneElement(children, {
        id,
        required,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': msg ? hintId : undefined,
      })}
      {msg && (
        <FieldHint id={hintId} error={!!error}>
          {msg}
        </FieldHint>
      )}
    </div>
  );
}
