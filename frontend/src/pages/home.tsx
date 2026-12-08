import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { NAV_GROUP_LABEL, type NavItem } from '@/lib/access';
import { PageHeader } from '@/components/app/page-header';

/** Für Rollen, deren Bereiche noch nicht neu gebaut sind: Wegweiser statt leerer Seite. */
export function HomePage({ items, name }: { items: NavItem[]; name: string }) {
  const work = items.filter((i) => i.group !== 'hilfe');
  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 py-7">
      <PageHeader title={`Hallo ${name.split(' ')[0]}`} description="Deine Bereiche. Was noch nicht neu gestaltet ist, öffnet das bisherige CRM." />
      <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
        {work.map((i) => {
          const inner = (
            <>
              <span className="text-xs text-muted-foreground">{NAV_GROUP_LABEL[i.group]}</span>
              <span className="mt-1 flex items-center justify-between gap-2 font-medium">
                {i.label}
                {!i.to && <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden />}
              </span>
            </>
          );
          const cls = 'glass shadow-card relative flex flex-col rounded-lg px-5 py-4 transition-shadow hover:shadow-float focus-visible:outline-2 focus-visible:outline-ring';
          return (
            <li key={i.id}>
              {i.to ? (
                <Link to={i.to} className={cls}>{inner}</Link>
              ) : (
                <a href={i.href} className={cls} {...(i.newTab ? { target: '_blank', rel: 'noopener' } : {})}>{inner}</a>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
