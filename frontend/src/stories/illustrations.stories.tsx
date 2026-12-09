import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/toaster';
import { DENTIST_PHASES } from '@/lib/phases';
import { Illustration, type IllustrationName } from '@/components/edc/illustrations';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const ALL: { name: IllustrationName; label: string; use: string }[] = [
  { name: 'shade-fan', label: 'Zahnfarbring', use: 'Anmeldung, Erkennungszeichen' },
  { name: 'search', label: 'Zahn mit Lupe', use: 'Keine Treffer' },
  { name: 'dates', label: 'Kalender mit Farbmuster', use: 'Keine Termine, keine Rückrufe' },
  { name: 'labs', label: 'Zirkon-Ronde mit Fräser', use: 'Keine Labore' },
  { name: 'stats', label: 'Säulen aus Zahnfarben', use: 'Statistik ohne Daten, Protokoll leer' },
  { name: 'success', label: 'Krone mit Glanz', use: 'Erfolg: A-Kunde, Auftrag erhalten' },
  { name: 'error', label: 'Zahn mit Riss', use: 'Laden fehlgeschlagen' },
  { name: 'empty', label: 'Zahn-Umriss', use: 'Allgemein leer' },
];

const meta = { title: 'Brand/Illustrationen', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Alle: Story = {
  render: () => (
    <div className="grid max-w-[1100px] grid-cols-2 gap-4 md:grid-cols-4">
      {ALL.map((a) => (
        <Card key={a.name} className="grid justify-items-center gap-2 p-5 text-center">
          <Illustration name={a.name} className="w-40" />
          <b className="font-medium">{a.label}</b>
          <span className="text-[13px] text-muted-foreground">{a.use}</span>
        </Card>
      ))}
    </div>
  ),
};

export const Leerzustaende: Story = {
  name: 'Leerzustände',
  render: () => (
    <div className="grid max-w-[1100px] gap-4 md:grid-cols-3">
      <Card>
        <EmptyState title="Keine Zahnärzte gefunden">Kein Zahnarzt passt zu „Praxis Nord“.</EmptyState>
      </Card>
      <Card>
        <EmptyState title="Keine anstehenden Termine">Neue Termine erscheinen hier, sobald sie eingetragen sind.</EmptyState>
      </Card>
      <Card>
        <EmptyState title="Vorlagen konnten nicht geladen werden">Bitte die Seite neu laden.</EmptyState>
      </Card>
    </div>
  ),
};

const STEPS = DENTIST_PHASES.slice(0, 6).map((label, i) => ({ id: i + 1, label }));

function Moment() {
  const [phase, setPhase] = useState(5);
  const [celebrate, setCelebrate] = useState(0);
  const reach = () => {
    setPhase(6);
    setCelebrate((n) => n + 1);
    notify.celebrate('Praxis Dr. Albers ist jetzt A-Kunde', 'Stufe 6 von 6 erreicht.');
  };
  return (
    <Card className="grid max-w-[480px] gap-5 p-6">
      <PhaseProgress phase={phase} steps={STEPS} labelOf={(p) => DENTIST_PHASES[p - 1] ?? ''} celebrate={celebrate} onSelect={(p) => (p === 6 ? reach() : setPhase(p))} />
      <div className="flex gap-2">
        <Button onClick={reach}>A-Kunde erreichen</Button>
        <Button variant="outline" onClick={() => setPhase(5)}>
          Zurück auf B-Kunde
        </Button>
      </div>
    </Card>
  );
}

export const Erfolgsmoment: Story = { render: () => <Moment /> };
