import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { Country } from '@/api/hooks';
import { ZipCodesPage } from '@/pages/zip-codes';

const countries: Country[] = [
  { id: 1, country_name: 'Deutschland', country_code: 'DE' },
  { id: 2, country_name: 'Österreich', country_code: 'AT' },
  { id: 3, country_name: 'Schweiz', country_code: 'CH' },
];

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['countries'], countries);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Postleitzahlen', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Laender: Story = {
  name: 'Länder',
  render: () => (
    <Seeded>
      <ZipCodesPage />
    </Seeded>
  ),
};
