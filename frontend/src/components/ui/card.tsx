import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * `solid` (Standard): feste Arbeitsfläche für Daten, wie die Karten auf rainerehrich.de.
 * `glass`: nur für Rahmen und schwebende Ebenen, nie für dichte Daten.
 */
export function Card({ className, variant = 'solid', ...props }: React.ComponentProps<'div'> & { variant?: 'solid' | 'glass' }) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(variant === 'solid' ? 'surface rounded-card' : 'glass relative rounded-lg shadow-card', className)}
      {...props}
    />
  );
}
