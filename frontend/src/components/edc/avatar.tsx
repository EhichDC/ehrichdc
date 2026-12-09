import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

/** Farbtöne (OKLCH-Hue) für Avatare: Petrol, Violett, Bernstein, Türkis, Himmelblau, Koralle, Rosé, Grün. */
const HUES = [215, 285, 65, 175, 250, 30, 345, 145];

/** Fester Farbton je Name: dieselbe Praxis hat überall dieselbe Farbe. */
function hueOf(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length]!;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ '--h': hueOf(name) } as React.CSSProperties}
      className={cn('avatar-tint grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold', className)}
    >
      {initials(name)}
    </span>
  );
}
