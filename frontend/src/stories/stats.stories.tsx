import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Route, Routes } from 'react-router';
import type { CurrentUser } from '@/api/types';
import { StatsPage } from '@/pages/stats';
import { users } from './fixtures';
import { DENTIST_SCALE, MonthlyChart, PhaseLegend, ShareBar, StatTile } from '@/components/app/stats/charts';
import { Card } from '@/components/ui/card';

// Erfundene Zahlen
const months = ['Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'].map((m, i) => ({
  label: `${m} 2026`,
  counts: [12 + i * 3, 9 + (i % 3) * 4, 6 + i, 3 + (i % 2) * 2, 1 + (i % 3), 5 + (i % 4)],
}));

const meta = { title: 'Seiten/Statistik', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Kennzahlen: Story = {
  render: () => (
    <div className="grid max-w-[1100px] grid-cols-4 gap-4">
      <StatTile label="Neue Kontakte" value="214" delta={{ text: '+12 %', dir: 1, vs: 'ggü. Vorzeitraum' }} />
      <StatTile label="Termin vereinbart oder weiter" value="31 %" delta={{ text: '−4 Pkt.', dir: -1, vs: 'ggü. Vorzeitraum' }} />
      <StatTile label="Auftrag erhalten" value="9" delta={{ text: '±0 %', dir: 0, vs: 'ggü. Vorzeitraum' }} hint="4 % der neuen Kontakte" />
      <StatTile label="Kein Interesse" value="18 %" goodWhenUp={false} delta={{ text: '−3 Pkt.', dir: -1, vs: 'ggü. Vorzeitraum' }} />
    </div>
  ),
};

export const Monate: Story = {
  render: () => (
    <Card className="max-w-[1100px] p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">Neue Kontakte je Monat</h2>
        <PhaseLegend />
      </div>
      <div className="mt-4">
        <MonthlyChart months={months} />
      </div>
    </Card>
  ),
};

export const Anteile: Story = {
  render: () => (
    <Card className="grid max-w-[1100px] gap-5 p-6">
      <ShareBar label="Ausgewählter Zeitraum" counts={[80, 52, 41, 18, 9, 38]} />
      <ShareBar label="Vergleichszeitraum" counts={[60, 40, 30, 20, 7, 50]} />
      <ShareBar label="Ohne Kontakte" counts={[0, 0, 0, 0, 0, 0]} />
    </Card>
  ),
};

export const Zahnaerzte: Story = {
  name: 'Zahnärzte (sechs Stufen)',
  render: () => (
    <Card className="grid max-w-[1100px] gap-5 p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold">Neue Zahnärzte je Monat</h2>
        <PhaseLegend scale={DENTIST_SCALE} />
      </div>
      <MonthlyChart months={months} scale={DENTIST_SCALE} />
      <ShareBar label="Ausgewählter Zeitraum" counts={[44, 16, 5, 3, 9, 6]} scale={DENTIST_SCALE} />
    </Card>
  ),
};

/* ---------- Ganze Seite mit erfundenen Zahlen (fetch-Mock wie der Server antwortet) ---------- */

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** Erfundene Monatszählung je Stufe, deterministisch; Server-Format: neueste zuerst, Index 6 = ohne Labor. */
function fakeStats(body: { start_date: string; end_date: string }) {
  const a = new Date(`${body.start_date}T00:00:00`);
  const b = new Date(`${body.end_date}T00:00:00`);
  const all: Record<string, number[]> = {};
  const rows: number[][] = [];
  for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d <= b; d.setMonth(d.getMonth() + 1)) {
    const k = d.getMonth() + d.getFullYear() * 12;
    const w = (n: number) => Math.round(n * (1 + 0.25 * Math.sin(k * 1.7 + n)));
    rows.push([w(22) + (k % 5), w(9), w(6), w(3), w(4) + (k % 2), w(2), k % 4]);
  }
  rows.reverse().forEach((r, i) => {
    const d = new Date(b.getFullYear(), b.getMonth() - i, 1);
    all[`${MONTHS[d.getMonth()]} ${d.getFullYear()}`] = r;
  });
  const total = rows.reduce((acc, r) => acc.map((v, i) => v + r[i]!), [0, 0, 0, 0, 0, 0]);
  return { labels: [], current_range: total.slice(0, 6), previous_range: total.slice(0, 6).map((v, i) => Math.round(v * [1.1, 0.8, 0.9, 1.2, 0.7, 1.3][i]!)), all };
}

function mockStats() {
  const orig = window.fetch;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } });
    if (url.pathname.startsWith('/api/stats/')) return json(fakeStats(JSON.parse(String(init?.body ?? '{}'))));
    if (url.pathname === '/api/labs') return json({ data: { data: [{ id: 1, name: 'Dentallabor Muster', city: 'Dortmund' }] } });
    return orig(input, init);
  };
  return () => {
    window.fetch = orig;
  };
}

function Page({ me, kind }: { me: CurrentUser; kind: 'contact' | 'dentist' }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], me);
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <div className="flex h-screen">
        <Routes>
          <Route path="*" element={<StatsPage key={kind} kind={kind} />} />
        </Routes>
      </div>
    </QueryClientProvider>
  );
}

export const SeiteKontakte: Story = {
  name: 'Seite: Kontakte',
  parameters: { bare: true, route: '/statistik' },
  beforeEach: mockStats,
  render: () => <Page me={users.Admin!} kind="contact" />,
};
export const SeiteZahnaerzte: Story = {
  name: 'Seite: Zahnärzte',
  parameters: { bare: true, route: '/zahnarzt-statistik?zeitraum=12m' },
  beforeEach: mockStats,
  render: () => <Page me={users.Admin!} kind="dentist" />,
};
