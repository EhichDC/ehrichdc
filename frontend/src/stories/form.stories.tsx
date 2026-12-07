import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { Kbd } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, InputGroup, Textarea } from '@/components/ui/input';
import { FieldHint, Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PhaseSwatch } from '@/components/edc/phase-chip';
import { RING } from '@/lib/phases';

const meta = { title: 'Bedienelemente/Formular' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Eingabefelder: Story = {
  render: () => (
    <Card className="grid w-[460px] gap-4 p-6">
      <InputGroup icon={<Search />} end={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>} placeholder="Name, Ort oder Telefon suchen" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="tel">Telefon</Label>
          <Input id="tel" defaultValue="0231 / 98 76 54 32" className="num" />
          <FieldHint>Festnetz oder Mobil</FieldHint>
        </div>
        <div>
          <Label htmlFor="mail">E-Mail</Label>
          <Input id="mail" placeholder="name@beispiel.de" aria-invalid />
          <FieldHint error>Fehlt – nötig für die Bestätigung.</FieldHint>
        </div>
      </div>
      <div>
        <Label htmlFor="note">Notiz</Label>
        <Textarea id="note" placeholder="Was wurde besprochen?" />
      </div>
    </Card>
  ),
};

export const PhaseAuswaehlen: Story = {
  name: 'Select (Phase)',
  render: () => (
    <div className="w-[280px]">
      <Label>Phase</Label>
      <Select defaultValue="2">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RING.map((p) => (
            <SelectItem key={p.id} value={String(p.id)}>
              <PhaseSwatch phase={p.id} /> {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  ),
};

function SwitchDemo() {
  const [sms, setSms] = useState(true);
  const [login, setLogin] = useState(false);
  return (
    <Card className="grid w-[420px] gap-4 p-6">
      {[
        { v: sms, set: setSms, t: 'SMS-Erinnerung am Vortag', d: 'Patient bekommt um 13:00 Uhr eine SMS' },
        { v: login, set: setLogin, t: 'Labor-Login erlaubt', d: 'Mitarbeiter können sich anmelden' },
      ].map((s) => (
        <label key={s.t} className="flex cursor-pointer items-center gap-3">
          <Switch checked={s.v} onCheckedChange={s.set} />
          <span>
            <b className="block font-medium">{s.t}</b>
            <small className="block text-[13px] text-muted-foreground">{s.d}</small>
          </span>
        </label>
      ))}
    </Card>
  );
}

export const Schalter: Story = { render: () => <SwitchDemo /> };
