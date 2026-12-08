import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { LoginPage } from '@/pages/login';
import { ForgotPasswordPage } from '@/pages/password';

function Shell({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={qc}>
      <div className="h-screen">{children}</div>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/Anmelden', parameters: { layout: 'fullscreen', bare: true } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Absenden läuft in Storybook ins Leere. */
export const Anmelden: Story = { render: () => <Shell><LoginPage /></Shell> };
export const PasswortVergessen: Story = { name: 'Passwort vergessen', render: () => <Shell><ForgotPasswordPage /></Shell> };
