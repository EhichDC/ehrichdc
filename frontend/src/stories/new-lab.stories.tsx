import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { NewLabDialog } from '@/components/app/new-lab-form';
import { NewLabPage } from '@/pages/new-lab';

function Client({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Neuer EDC-Kunde', parameters: { layout: 'fullscreen', bare: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Öffentliche Registrierung (`/neu/neues-labor`), Link aus der Anfrage-Mail. */
export const Registrierung: Story = {
  render: () => (
    <Client>
      <div style={{ height: '100vh' }}>
        <NewLabPage />
      </div>
    </Client>
  ),
};

/** Dialog in der Laborliste für Admin und Mitarbeiter. */
export const DialogLaborliste: Story = {
  name: 'Dialog (Laborliste)',
  render: () => (
    <Client>
      <NewLabDialog open onOpenChange={() => {}} onCreated={() => {}} />
    </Client>
  ),
};
