import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * `solid` (Standard): Platte – klares Glas ohne Rand für Daten und Formulare, wie Tabelle und Kennzahlen.
 * `glass`: schwebendes Glas für Rahmen und Ebenen über dem Inhalt.
 */
export function Card({ className, variant = 'solid', ...props }: React.ComponentProps<'div'> & { variant?: 'solid' | 'glass' }) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(variant === 'solid' ? 'plate rounded-card' : 'glass relative rounded-lg shadow-card', className)}
      {...props}
    />
  );
}
