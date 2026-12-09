import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Ladeanzeige. Steht nie allein ohne Text, außer in Buttons mit eigenem Label. */
export function Spinner({ className, label = 'Lädt' }: { className?: string; label?: string }) {
  return <Loader2 role="status" aria-label={label} className={cn('size-4 animate-spin text-current', className)} />;
}
