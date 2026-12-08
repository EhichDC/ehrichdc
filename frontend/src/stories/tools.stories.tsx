import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { ToolsPage } from '@/pages/tools';

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['countries'], [
      { id: 1, country_name: 'Deutschland', country_code: 'DE' },
      { id: 2, country_name: 'Österreich', country_code: 'AT' },
    ]);
    q.setQueryData(['circle-settings'], { radius_start: '5', radius_inc: '5', radius_max: '50' });
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/Tools', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {
  render: () => (
    <Seeded>
      <ToolsPage nav={[{ id: 'settings', label: 'Einstellungen', group: 'verwaltung', href: '#' }]} />
    </Seeded>
  ),
};
