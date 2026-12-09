import logoUrl from '@/assets/edc-logo.svg';
import { cn } from '@/lib/utils';

/** EDC-Bildmarke als Maske: Farbe kommt über bg-* (violett auf hell, weiß auf Petrol). Nie umfärben außer diesen beiden. */
export function Logo({ className, position = 'center' }: { className?: string; position?: 'center' | 'left' }) {
  const mask = `url(${logoUrl}) ${position} / contain no-repeat`;
  return <span role="img" aria-label="EDC" className={cn('block', className)} style={{ mask, WebkitMask: mask }} />;
}
