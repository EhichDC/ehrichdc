import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { LinkItem } from '@/api/hooks';
import { LinksPage } from '@/pages/links';

// Erfundene Lesezeichen
const links: LinkItem[] = [
  { id: 1, title: 'Abrechnungsportal', url: 'https://abrechnung.beispiel.de', parent_id: null, sort: 1 },
  { id: 2, title: 'Telefonleitfaden', url: 'https://wiki.beispiel.de/telefon', parent_id: null, sort: 2 },
  { id: 3, title: 'Leitfaden Erstgespräch', url: 'https://wiki.beispiel.de/telefon/erstgespraech', parent_id: 2, sort: 3 },
  { id: 4, title: 'Kartenansicht Labore', url: 'https://karte.beispiel.de', parent_id: null, sort: 4 },
];

function Seeded({ data, children }: { data: LinkItem[] | undefined; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    if (data) q.setQueryData(['links'], data);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Links', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Liste: Story = {
  render: () => (
    <Seeded data={links}>
      <LinksPage />
    </Seeded>
  ),
};

export const Leer: Story = {
  render: () => (
    <Seeded data={[]}>
      <LinksPage />
    </Seeded>
  ),
};
