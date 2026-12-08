import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { CalendarDays, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Combobox } from '@/components/ui/combobox';
import { FormField } from '@/components/ui/form-field';
import { Input, Textarea } from '@/components/ui/input';
import { DateField, TimeSelect } from '@/components/ui/date-time-picker';
import { Label } from '@/components/ui/label';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/components/ui/toaster';

const meta = { title: 'Bausteine/Auswahl und Felder' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const labs = [
  { value: '1', label: 'Dentallabor Muster', hint: '44135 Dortmund · 3 km' },
  { value: '2', label: 'Zahntechnik Beispiel', hint: '44137 Dortmund · 5 km' },
  { value: '3', label: 'Keramik Studio Nord', hint: '44787 Bochum · 18 km' },
  { value: '4', label: 'Labor am Markt', hint: '58095 Hagen · 24 km' },
  { value: '5', label: 'Dental-Werkstatt West', hint: '44623 Herne · 27 km' },
];

function Fields() {
  const [lab, setLab] = useState<string | null>('1');
  const [day, setDay] = useState('2026-12-11');
  const [from, setFrom] = useState('10:00');
  const [to, setTo] = useState('10:45');
  const [all, setAll] = useState(true);
  return (
    <Card className="grid w-[460px] gap-4 p-6">
      <FormField label="Labor" hint="Vorschläge nach Entfernung zur PLZ des Patienten">
        <Combobox options={labs} value={lab} onChange={setLab} placeholder="Labor wählen" searchPlaceholder="Labor oder Ort suchen …" />
      </FormField>
      <FormField label="Datum" required>
        <DateField value={day} onChange={setDay} clearable={false} className="min-w-0" />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Von">
          <TimeSelect value={from} onChange={setFrom} />
        </FormField>
        <FormField label="Bis">
          <TimeSelect value={to} onChange={setTo} />
        </FormField>
      </div>
      <FormField label="E-Mail" error="Bitte eine gültige E-Mail-Adresse eingeben.">
        <Input defaultValue="renate@beispiel" />
      </FormField>
      <div className="flex items-center gap-2.5">
        <Checkbox id="all" checked={all} onCheckedChange={(v) => setAll(v === true)} />
        <Label htmlFor="all" className="mb-0 font-normal">Auch archivierte Kontakte zeigen</Label>
      </div>
    </Card>
  );
}

export const Felder: Story = { render: () => <Fields /> };

export const Umschalter: Story = {
  render: () => (
    <Tabs defaultValue="liste" className="w-[460px]">
      <TabsList>
        <TabsTrigger value="liste"><List /> Liste</TabsTrigger>
        <TabsTrigger value="kalender"><CalendarDays /> Kalender</TabsTrigger>
      </TabsList>
      <TabsContent value="liste" className="mt-4 text-muted-foreground">Termine als Liste, nach Datum sortiert.</TabsContent>
      <TabsContent value="kalender" className="mt-4 text-muted-foreground">Termine als Wochenkalender.</TabsContent>
    </Tabs>
  ),
};

export const Seitenpanel: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger asChild>
        <Button variant="outline">Kontakt bearbeiten</Button>
      </SheetTrigger>
      <SheetContent
        title="Kontakt bearbeiten"
        description="Renate Kowalski · Eingang 04.12."
        footer={
          <>
            <SheetClose asChild><Button variant="outline">Abbrechen</Button></SheetClose>
            <Button onClick={() => notify.success('Kontakt gespeichert', 'Renate Kowalski')}>Speichern</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Vorname"><Input defaultValue="Renate" /></FormField>
            <FormField label="Nachname"><Input defaultValue="Kowalski" /></FormField>
          </div>
          <FormField label="Telefon"><Input className="num" defaultValue="0231 / 44 55 66" /></FormField>
          <FormField label="E-Mail"><Input defaultValue="renate@beispiel.de" /></FormField>
          <div className="grid grid-cols-[120px_1fr] gap-3">
            <FormField label="PLZ"><Input className="num" defaultValue="44135" /></FormField>
            <FormField label="Ort"><Input defaultValue="Dortmund" /></FormField>
          </div>
          <FormField label="Anliegen"><Textarea defaultValue="Interesse an Implantatberatung." /></FormField>
        </div>
      </SheetContent>
    </Sheet>
  ),
};
