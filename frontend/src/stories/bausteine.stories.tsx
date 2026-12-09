import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ChevronDown, ChevronUp, Info, PhoneCall, ShieldCheck, TriangleAlert } from 'lucide-react';
import { PhaseChip } from '@/components/edc/phase-chip';
import { PhaseMeter } from '@/components/edc/phase-meter';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle, LoadError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Calendar } from '@/components/ui/calendar';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DateField, DateRangePicker, DateTimePicker, TimeSelect } from '@/components/ui/date-time-picker';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { PHASES } from '@/lib/phases';

const meta = { title: 'Bausteine/Neu im Redesign', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const DatumUndUhrzeit: Story = {
  name: 'Datum und Uhrzeit',
  render: function Render() {
    const [a, setA] = useState<Date | null>(null);
    const [b, setB] = useState<Date | null>(new Date(2026, 11, 9, 14, 30));
    const [c, setC] = useState<Date | null>(null);
    return (
      <div className="grid max-w-md gap-6">
        <label className="grid gap-1.5">
          <span className="text-[13px] font-medium">Rückruf (leer, mit Schnellwahl)</span>
          <DateTimePicker value={a} onChange={setA} futureOnly aria-label="Rückruf am" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[13px] font-medium">Rückruf (gesetzt)</span>
          <DateTimePicker value={b} onChange={setB} aria-label="Rückruf am" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[13px] font-medium">Nur Datum</span>
          <DateTimePicker value={c} onChange={setC} withTime={false} aria-label="Datum" />
        </label>
        <DateTimePicker value={null} onChange={() => {}} disabled aria-label="Deaktiviert" placeholder="Deaktiviert" />
      </div>
    );
  },
};

export const FormularFelder: Story = {
  name: 'Datum, Zeitraum, Uhrzeit (Formulare)',
  render: function Render() {
    const [birthday, setBirthday] = useState('1968-04-21');
    const [range, setRange] = useState({ from: '', to: '' });
    const [from, setFrom] = useState('08:00');
    const [to, setTo] = useState('16:00');
    return (
      <div className="grid max-w-md gap-6">
        <label className="grid gap-1.5">
          <span className="text-[13px] font-medium">Geburtstag (Monat und Jahr als Auswahl)</span>
          <DateField value={birthday} onChange={setBirthday} compact years={[1930, 2008]} className="w-[220px]" aria-label="Geburtstag" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[13px] font-medium">Tage freihalten (ein Tag oder Zeitraum)</span>
          <DateRangePicker value={range} onChange={setRange} min="2026-12-08" placeholder="Tage wählen" aria-label="Tage freihalten" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5">
            <span className="text-[13px] font-medium">Von</span>
            <TimeSelect value={from} onChange={setFrom} aria-label="Von" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[13px] font-medium">Bis</span>
            <TimeSelect value={to} onChange={setTo} aria-label="Bis" />
          </label>
        </div>
      </div>
    );
  },
};

export const Kalender: Story = {
  render: function Render() {
    const [d, setD] = useState<Date | undefined>(new Date());
    return (
      <Card className="inline-block p-2">
        <Calendar mode="single" selected={d} onSelect={setD} />
      </Card>
    );
  },
};

export const PhasenMeter: Story = {
  name: 'Phasen-Meter (EDC)',
  render: () => (
    <div className="grid gap-3">
      {PHASES.map((p) => (
        <div key={p.id} className="flex items-center gap-4">
          <PhaseMeter phase={p.id} />
          <PhaseChip phase={p.id} />
        </div>
      ))}
    </div>
  ),
};

export const ListeneintragUndAccordion: Story = {
  name: 'Listeneintrag und Accordion',
  render: () => (
    <Card className="max-w-[480px] p-6">
      <Item>
        <ItemMedia>
          <Checkbox aria-label="erledigt" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Termin eintragen für Laborbesuch</ItemTitle>
          <ItemDescription className="line-clamp-2">
            Erst Padento-Phase „Labortermin vereinbart“ drücken, dann Termin auswählen. Danach geht automatisch eine Mail mit Termin und Kontaktdaten an den Patienten.
          </ItemDescription>
        </ItemContent>
      </Item>
      <Item>
        <ItemMedia>
          <Checkbox aria-label="erledigt" defaultChecked />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className="text-muted-foreground line-through decoration-muted-foreground/50">Kontakt telefonisch erreicht</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Button variant="ghost" size="sm">
            Bearbeiten
          </Button>
        </ItemActions>
      </Item>
      <Accordion type="single" collapsible className="mt-4">
        <AccordionItem value="lab">
          <AccordionTrigger>Labor</AccordionTrigger>
          <AccordionContent>Noch keinem Labor zugeordnet.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="intern">
          <AccordionTrigger>Intern</AccordionTrigger>
          <AccordionContent>Padento-Schleife: Nein · Zurückgeleitet: Nie</AccordionContent>
        </AccordionItem>
      </Accordion>
      <Collapsible className="mt-2">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            3 erledigte anzeigen
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="py-2 text-muted-foreground">Erledigte Aufgaben …</p>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  ),
};

export const Hinweise: Story = {
  render: () => (
    <div className="grid max-w-[520px] gap-3">
      <Alert>
        <Info />
        <AlertTitle>Kontakt liegt in der Padento-Schleife</AlertTitle>
        <AlertDescription>Das Labor bekommt keine eigene Mail.</AlertDescription>
      </Alert>
      <Alert variant="due">
        <TriangleAlert />
        <AlertTitle>Anna Beispiel arbeitet gerade an diesem Kontakt</AlertTitle>
        <AlertDescription>Geöffnet um 10:12 Uhr. Damit niemand doppelt anruft, bitte kurz abstimmen.</AlertDescription>
      </Alert>
      <Alert variant="success">
        <ShieldCheck />
        <AlertTitle>Einwilligung liegt vor</AlertTitle>
        <AlertDescription>Erteilt am 03.12.2026 · Löschung geplant am 03.12.2029</AlertDescription>
      </Alert>
      <LoadError>Kontakte konnten nicht geladen werden.</LoadError>
      <Alert variant="due" className="py-2.5">
        <AlertDescription>Ohne Symbol und Titel, z. B. als Auswirkung einer Auswahl im Dialog.</AlertDescription>
      </Alert>
    </div>
  ),
};

export const LadenGruppenTrenner: Story = {
  name: 'Laden, Gruppen, Trenner',
  render: () => (
    <div className="flex items-center gap-6">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <Spinner /> Lädt …
      </span>
      <Button disabled>
        <Spinner /> Speichert
      </Button>
      <Separator orientation="vertical" className="h-8" />
      <ButtonGroup>
        <Button variant="ghost" size="icon-sm" aria-label="Vorheriger Kontakt">
          <ChevronUp />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Nächster Kontakt">
          <ChevronDown />
        </Button>
      </ButtonGroup>
    </div>
  ),
};

export const Vorschaukarte: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger asChild>
        <a href="#" className="font-medium text-primary-dark underline underline-offset-4">
          Erika Beispiel
        </a>
      </HoverCardTrigger>
      <HoverCardContent>
        <b className="block text-[15px]">Erika Beispiel</b>
        <span className="num block text-muted-foreground">+49 160 0000000</span>
        <div className="mt-3 flex items-center gap-2">
          <PhaseChip phase={3} />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-highlight-ink">
          <PhoneCall className="size-3.5" /> Rückruf morgen 9:00
        </p>
      </HoverCardContent>
    </HoverCard>
  ),
};

export const ZiehbarerBereich: Story = {
  name: 'Ziehbarer Bereich und Scrollen',
  render: () => (
    <div className="h-[360px]">
      <ResizablePanelGroup>
        <ResizablePanel minSize={240}>
          <Card className="h-full p-6">Liste</Card>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={380} minSize={280} maxSize={560}>
          <Card className="h-full overflow-hidden">
            <ScrollArea className="h-full">
              <div className="p-6">
                {Array.from({ length: 30 }, (_, i) => (
                  <p key={i} className="py-1">
                    Verlaufseintrag {i + 1}
                  </p>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};
