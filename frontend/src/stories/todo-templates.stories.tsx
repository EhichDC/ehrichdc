import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { TodoTemplate } from '@/api/hooks';
import { TodoTemplatesPage } from '@/pages/todo-templates';

// Erfundene Vorlagen
const mk = (queued: number, titles: string[], start: number): TodoTemplate[] =>
  titles.map((title, i) => ({ id: start + i, title, is_queued: queued, order: i + 1 }));
const lists = {
  withWaiting: mk(1, ['Begrüßungsanruf', 'Kostenvoranschlag anfragen', 'Termin im Labor vereinbaren', 'Nachfassen nach einer Woche'], 1),
  withoutWaiting: mk(0, ['Rückruf innerhalb von 24 Stunden', 'Unterlagen per Post schicken', 'Beratungstermin bestätigen'], 20),
};

function Seeded({ data, children }: { data: typeof lists; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['todo-templates'], data);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/ToDo-Vorlagen', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Listen: Story = {
  render: () => (
    <Seeded data={lists}>
      <TodoTemplatesPage />
    </Seeded>
  ),
};

export const EineListeLeer: Story = {
  render: () => (
    <Seeded data={{ ...lists, withoutWaiting: [] }}>
      <TodoTemplatesPage />
    </Seeded>
  ),
};
