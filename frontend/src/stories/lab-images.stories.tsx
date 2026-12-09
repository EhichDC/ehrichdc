import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { LabImage } from '@/api/hooks';
import { LabImages } from '@/components/app/lab-images';

// Platzhalterbilder als SVG (keine echten Laborfotos)
const svg = (hue: number, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${hue} 35% 78%)"/><text x="150" y="160" font-family="sans-serif" font-size="28" text-anchor="middle" fill="hsl(${hue} 30% 30%)">${label}</text></svg>`)}`;
const img = (id: number, type: string, i: number, label: string): LabImage => ({ id, type, order: i + 1, url: svg(190 + i * 25, label), thumbnail_url: svg(190 + i * 25, label) });

function Seeded({ data, children }: { data: { bilder: LabImage[]; zert: LabImage[] }; children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['lab-images', 1], data);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Labor-Detail/Bilder und Zertifikate', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const MitBildern: Story = {
  name: 'Mit Bildern',
  render: () => (
    <Seeded data={{ bilder: ['Empfang', 'Werkstatt', 'Keramik', 'Team'].map((l, i) => img(i + 1, 'bilder', i, l)), zert: [img(10, 'zert', 0, 'ISO 9001')] }}>
      <div className="max-w-[760px]">
        <LabImages labId={1} />
      </div>
    </Seeded>
  ),
};

export const Leer: Story = {
  render: () => (
    <Seeded data={{ bilder: [], zert: [] }}>
      <div className="max-w-[760px]">
        <LabImages labId={1} />
      </div>
    </Seeded>
  ),
};
