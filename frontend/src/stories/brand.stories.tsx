import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { Phone } from 'lucide-react';
import tokens from '../../design/tokens.json';
import { Logo } from '@/components/edc/logo';
import { PhaseRing } from '@/components/edc/phase-ring';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** Brandkit: liest design/tokens.json direkt, damit die Doku nie vom Stand abweicht. */
const meta = { title: 'Brand/Brandkit', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Tok = { name: string; value: string | Record<string, string>; usage?: string };
const light = (v: Tok['value']) => (typeof v === 'string' ? v : v.light);
const dark = (v: Tok['value']) => (typeof v === 'string' ? v : v.dark);

function Block({ title, children, note }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="font-display text-[22px] font-semibold leading-7">{title}</h2>
      {note && <p className="mt-1 max-w-[70ch] text-muted-foreground">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const GROUPS: { title: string; match: (n: string) => boolean }[] = [
  { title: 'Grund und Text', match: (n) => /^(background|foreground|card|muted|border|input|accent)/.test(n) },
  { title: 'Petrol und Hauptaktion', match: (n) => /^(primary|ring|cta)/.test(n) },
  { title: 'Signale', match: (n) => /^(highlight|success|destructive)/.test(n) },
  { title: 'Zahnfarbring', match: (n) => n.startsWith('phase') },
  { title: 'Diagramme', match: (n) => n.startsWith('chart') && !n.startsWith('chart-ink') },
];

export const Farben: Story = {
  render: () => {
    const all = tokens.color.tokens as Tok[];
    return (
      <Block title="Farben" note="Quelle: design/tokens.json, synchron mit rainerehrich.de. Links Hell, rechts Dunkel.">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-8">
            <h3 className="mb-3 text-[15px] font-semibold">{g.title}</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
              {all.filter((t) => g.match(t.name)).map((t) => (
                <Card key={t.name} className="overflow-hidden">
                  <div className="flex h-16">
                    <span className="flex-1" style={{ background: light(t.value).replace(/\{([\w-]+)\}/g, 'var(--$1)') }} />
                    <span className="w-14" style={{ background: dark(t.value).replace(/\{([\w-]+)\}/g, 'var(--$1)') }} />
                  </div>
                  <div className="px-3.5 py-2.5">
                    <b className="block text-[13px] font-semibold">{t.name}</b>
                    <span className="num block text-xs text-muted-foreground">{light(t.value)}</span>
                    {t.usage && <p className="mt-1 text-xs leading-4 text-muted-foreground">{t.usage}</p>}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </Block>
    );
  },
};

export const Schrift: Story = {
  render: () => (
    <Block title="Schrift" note="Inter trägt die ganze Arbeitsfläche, Ziffern tabellarisch. Lora steht nur im Seitentitel, als Brücke zu den Abschnittstiteln der Website.">
      <Card className="divide-y divide-border/70">
        {tokens.type.groups.flatMap((g) =>
          g.styles.map((s) => {
            const style = s as typeof s & { family?: string; letterSpacing?: string };
            return (
              <div key={s.name} className="grid grid-cols-[180px_minmax(0,1fr)] items-baseline gap-6 px-6 py-4">
                <div>
                  <b className="block text-[13px] font-semibold">{s.name}</b>
                  <span className="num text-xs text-muted-foreground">
                    {style.family === 'display' ? 'Lora' : 'Inter'} · {s.fontSize}/{s.lineHeight} · {s.fontWeight}
                  </span>
                </div>
                <span
                  className={style.family === 'display' ? 'font-display' : 'num'}
                  style={{ fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, letterSpacing: style.letterSpacing }}
                >
                  {s.sample}
                </span>
              </div>
            );
          }),
        )}
      </Card>
    </Block>
  ),
};

export const FormUndEbenen: Story = {
  name: 'Form und Ebenen',
  render: () => (
    <Block
      title="Form und Ebenen"
      note="Daten stehen auf festen Flächen wie die Karten der Website. Glas trägt nur Rahmen und schwebende Ebenen. Die Pill ist der Hauptaktion vorbehalten."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <h3 className="text-[15px] font-semibold">Fest · surface</h3>
          <p className="mt-1 text-muted-foreground">Tabelle, Drawer-Inhalt, Formulare. Radius 22px, Website-Schatten.</p>
        </Card>
        <Card variant="glass" className="p-6">
          <h3 className="text-[15px] font-semibold">Glas · glass</h3>
          <p className="mt-1 text-muted-foreground">Drawer-Kopf beim Scrollen, Dialoge, Menüs, ⌘K. Radius 24px.</p>
        </Card>
        <div className="grid content-start gap-3">
          <Button size="lg">
            <Phone /> Hauptaktion
          </Button>
          <Button variant="outline">Zweitaktion</Button>
          <Button variant="ghost">Ruhige Aktion</Button>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {(tokens.radius.tokens as Tok[]).map((r) => (
          <div key={r.name} className="surface grid h-24 place-items-center text-center" style={{ borderRadius: light(r.value) }}>
            <span>
              <b className="block text-[13px]">{r.name}</b>
              <span className="num text-xs text-muted-foreground">{light(r.value)}</span>
            </span>
          </div>
        ))}
      </div>
    </Block>
  ),
};

export const Bewegung: Story = {
  render: () => (
    <Block
      title="Bewegung"
      note="Drei Dauern, eine Kurve: 120ms für Hover und Fokus, 200ms für Popover und Reiter, 320ms für Drawer und Kontaktwechsel. cubic-bezier(.2,.8,.2,1). Mit reduzierter Bewegung wird nur überblendet."
    >
      <div className="flex gap-4">
        {[120, 200, 320].map((ms) => (
          <button
            key={ms}
            type="button"
            className="surface group h-24 w-40 cursor-pointer rounded-card text-left"
          >
            <span
              className="m-4 block size-6 rounded-full bg-primary transition-transform ease-[cubic-bezier(.2,.8,.2,1)] group-hover:translate-x-20"
              style={{ transitionDuration: `${ms}ms` }}
            />
            <span className="num ml-4 text-xs text-muted-foreground">{ms}ms · Hover</span>
          </button>
        ))}
      </div>
    </Block>
  ),
};

export const LogoUndRing: Story = {
  name: 'Logo und Zahnfarbring',
  render: () => (
    <Block title="Logo und Zahnfarbring" note="Die violette Bildmarke bleibt unverändert. Der Zahnfarbring ist das CRM-eigene Element: Filter, Chip in der Tabelle, Stepper im Detail.">
      <div className="flex items-center gap-10">
        <Logo className="h-14 w-24 bg-[var(--logo-violet)]" />
        <div className="rounded-card bg-primary-dark p-5">
          <Logo className="h-14 w-24 bg-white" />
        </div>
      </div>
      <PhaseRing className="mt-8" value={3} counts={{ 1: 48, 2: 21, 3: 9, 4: 6, 5: 3, 6: 17 }} onChange={() => {}} />
    </Block>
  ),
};
