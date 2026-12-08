import type { Meta, StoryObj } from '@storybook/react-vite';
import { DENTIST_SCALE, MonthlyChart, PhaseLegend, ShareBar, StatTile } from '@/components/app/stats/charts';
import { Card } from '@/components/ui/card';

// Erfundene Zahlen
const months = ['Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'].map((m, i) => ({
  label: `${m} 2026`,
  counts: [12 + i * 3, 9 + (i % 3) * 4, 6 + i, 3 + (i % 2) * 2, 1 + (i % 3), 5 + (i % 4)],
}));

const meta = { title: 'Auswertung/Statistik', parameters: { layout: 'fullscreen' } } satisfies Meta;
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
