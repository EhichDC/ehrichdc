import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-phase-1 to-phase-2 text-xs font-semibold text-primary-dark shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_15%,transparent)]',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
