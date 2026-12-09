import type { ReactNode } from 'react';
import { ArrowUpRight, Download, FileArchive, FileText } from 'lucide-react';
import { PageHeader } from '@/components/app/page-header';
import { Card } from '@/components/ui/card';

/*
 * Hilfe & Material: schlichte Linkseiten. Die Dateien liefert Laravel unter /downloads/… aus.
 * Im Bestand hingen hier Bilder aus /img, die im Repo fehlen (die alten Seiten zeigen leere Rahmen).
 */

interface Item {
  title: string;
  description?: string;
  href: string;
  kind: 'pdf' | 'zip' | 'web';
}

const GUIDES: Item[] = [
  { title: 'Technische Einführung in Padento', href: '/downloads/guide/padento-einfuehrung', kind: 'pdf' },
  { title: 'Patienten gewinnen mit Padento', href: '/downloads/guide/patienten-gewinnen', kind: 'pdf' },
];

const DOWNLOADS: Item[] = [
  { title: 'Über Padento', href: '/downloads/ueber-padento', kind: 'pdf' },
  { title: 'Pressetext', href: '/downloads/pressetext', kind: 'pdf' },
  { title: 'Aufkleber', href: '/downloads/aufkleber', kind: 'zip' },
  { title: 'Aufkleber – Anleitung', href: '/downloads/aufkleber-anleitung', kind: 'pdf' },
  ...GUIDES,
  { title: 'Telefon-Fragebogen', href: '/downloads/telefon-fragebogen', kind: 'pdf' },
  { title: 'Padento-Gesprächsleitfaden', href: '/downloads/padentogespraechsleitfaden', kind: 'pdf' },
  { title: 'Padento-Logos', href: '/downloads/logos', kind: 'zip' },
];

const PARTNERS: Item[] = [
  { title: 'Dentalligent', description: 'dentalligent.de', href: 'http://www.dentalligent.de/', kind: 'web' },
  { title: 'synMedico', description: 'synmedico.com', href: 'http://www.synmedico.com/', kind: 'web' },
  { title: 'abcfinance', description: 'abcfinance.de', href: 'http://www.abcfinance.de/', kind: 'web' },
  { title: 'CareCapital', description: 'carecapital.de', href: 'http://www.carecapital.de/', kind: 'web' },
  { title: 'Denseo HiQ', description: 'denseo-hiq.de', href: 'http://www.denseo-hiq.de/de/', kind: 'web' },
];

const ICON: Record<Item['kind'], ReactNode> = { pdf: <FileText />, zip: <FileArchive />, web: <ArrowUpRight /> };
const KIND: Record<Item['kind'], string> = { pdf: 'PDF', zip: 'ZIP', web: 'Website' };

function ItemList({ items }: { items: Item[] }) {
  return (
    <Card className="max-w-[760px] p-1.5">
      <ul>
        {items.map((it) => (
          <li key={it.href}>
            <a
              href={it.href}
              {...(it.kind === 'web' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-3 outline-none hover:bg-primary/4 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="grid size-10 place-items-center rounded-full bg-primary/8 text-primary [&_svg]:size-[18px]">{ICON[it.kind]}</span>
              <span className="min-w-0">
                <b className="block font-medium">{it.title}</b>
                {it.description && <small className="block truncate text-[13px] text-muted-foreground">{it.description}</small>}
              </span>
              <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground group-hover:text-foreground">
                {KIND[it.kind]}
                {it.kind === 'web' ? <ArrowUpRight className="size-4" /> : <Download className="size-4" />}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const Page = ({ title, description, items }: { title: string; description: string; items: Item[] }) => (
  <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
    <PageHeader title={title} description={description} />
    <div className="mt-6">
      <ItemList items={items} />
    </div>
  </main>
);

export const GuidePage = () => <Page title="Padento Guide" description="Die beiden Teile des Guides als PDF." items={GUIDES} />;
export const DownloadsPage = () => <Page title="Downloads" description="Vorlagen und Material für Ihr Labor." items={DOWNLOADS} />;
export const PartnerPage = () => <Page title="Partner" description="Unternehmen, mit denen Padento zusammenarbeitet." items={PARTNERS} />;
