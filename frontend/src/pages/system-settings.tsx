import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useSaveSystemSettings, useSystemSettings, type SystemSetting } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input, noAutofill } from '@/components/ui/input';
import { RichText } from '@/components/ui/rich-text';
import { Skeleton } from '@/components/ui/skeleton';
import { notify } from '@/components/ui/toaster';

type Kind = 'number' | 'text' | 'tel' | 'email' | 'html';
interface FieldDef {
  /** Name in `settings`; der Code sucht die Einstellung darüber. */
  name: string;
  label: string;
  kind: Kind;
  unit?: string;
  hint?: string;
}
interface SectionDef {
  id: string;
  title: string;
  intro?: string;
  fields: FieldDef[];
}

const SECTIONS: SectionDef[] = [
  {
    id: 'verteilung',
    title: 'Kontaktverteilung',
    intro: 'So sucht das CRM für einen neuen Kontakt ein Labor: erst im kleinen Umkreis, dann schrittweise weiter.',
    fields: [
      { name: 'Patientenradius Start', label: 'Suchradius zu Beginn', kind: 'number', unit: 'km' },
      { name: 'Patientenradius Inkrementierung', label: 'Erweiterung je Schritt', kind: 'number', unit: 'km', hint: 'Wenn im Umkreis kein Labor liegt.' },
      { name: 'Patientenradius Ende', label: 'Größter Suchradius', kind: 'number', unit: 'km' },
      {
        name: 'Zeitraum zur überprüfung der Patientenanzahl',
        label: 'Zeitraum für den Kontaktvergleich',
        kind: 'number',
        unit: 'Tage',
        hint: 'Im Umkreis bekommt das Labor mit den wenigsten Kontakten in diesem Zeitraum den neuen Kontakt.',
      },
      { name: 'Entfernung für ab wann ein Kontakt ein neues Labor bekommen soll', label: 'Neues Labor ab Entfernung', kind: 'number', unit: 'km' },
      {
        name: 'Nach wie vielen Minuten soll ein Kontakt wieder freigegeben werden?',
        label: 'Geöffneten Kontakt freigeben nach',
        kind: 'number',
        unit: 'Minuten',
        hint: 'So lange ist ein Kontakt für andere gesperrt, während jemand ihn bearbeitet.',
      },
    ],
  },
  {
    id: 'padento',
    title: 'Erreichbarkeit Padento',
    intro: 'Erscheint in E-Mails über die Platzhalter [padentotel] und [padentomobil].',
    fields: [
      { name: 'Padento Telefonnummer', label: 'Telefon', kind: 'tel' },
      { name: 'Padento Handynummer', label: 'Handy', kind: 'tel' },
    ],
  },
  {
    id: 'formular',
    title: 'Formular auf padento.de',
    fields: [
      { name: 'Padento Formular Überschrift', label: 'Überschrift', kind: 'html' },
      { name: 'Padento Formular Hinweis unterhalb Formularfelder', label: 'Hinweis unter den Feldern', kind: 'html' },
      { name: 'Padento Formular DSGVO Text', label: 'Text zum Datenschutz', kind: 'html' },
      { name: 'Padento Formular Button Text', label: 'Beschriftung des Buttons', kind: 'html' },
      { name: 'Padento Formular Footer Text', label: 'Text unter dem Formular', kind: 'html' },
    ],
  },
  {
    id: 'kein-labor',
    title: 'Kein Labor gefunden',
    intro: 'Sieht ein Interessent, wenn im größten Suchradius kein Labor liegt.',
    fields: [
      { name: 'No Labs Found Title', label: 'Überschrift', kind: 'text' },
      { name: 'No Labs Found Body', label: 'Text', kind: 'html' },
    ],
  },
  {
    id: 'technik',
    title: 'Technik',
    fields: [
      { name: 'Error Email Address', label: 'Fehlermeldungen an', kind: 'email' },
      { name: 'Dev Email Address', label: 'Technische Mails an', kind: 'email' },
      { name: 'Upload Attachment Period', label: 'Frist für das Hochladen von Dokumenten', kind: 'number', unit: 'Stunden' },
    ],
  },
];

const key = (s: string) => s.trim().toLocaleLowerCase('de');

/** Systemweite Einstellungen: Kontaktverteilung, Texte im Formular, Technik. Nur Admin. */
export function SystemSettingsPage() {
  const { data, isLoading, isError } = useSystemSettings();
  const save = useSaveSystemSettings();
  const [draft, setDraft] = useState<Record<number, string>>({});

  // Bekannte Felder ihren Einstellungen zuordnen; Unbekanntes landet unter „Weitere“.
  const sections = useMemo(() => {
    const byName = new Map((data ?? []).map((s) => [key(s.name), s]));
    const used = new Set<number>();
    const out = SECTIONS.map((sec) => ({
      ...sec,
      rows: sec.fields.flatMap((f) => {
        const s = byName.get(key(f.name));
        if (!s) return [];
        used.add(s.id);
        return [{ f, s }];
      }),
    })).filter((sec) => sec.rows.length);
    const rest = (data ?? []).filter((s) => !used.has(s.id));
    if (rest.length)
      out.push({ id: 'weitere', title: 'Weitere', fields: [], rows: rest.map((s) => ({ f: { name: s.name, label: s.name, kind: 'text' as Kind, hint: s.description || undefined }, s })) });
    return out;
  }, [data]);

  const changes = (data ?? []).filter((s) => s.id in draft && draft[s.id] !== s.value).map((s) => ({ id: s.id, value: draft[s.id]! }));
  const invalid = sections.flatMap((sec) => sec.rows).filter(({ f, s }) => f.kind === 'number' && s.id in draft && !/^\d+$/.test(draft[s.id]!.trim()));
  const dirty = changes.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function onSave() {
    if (invalid.length) return;
    const failed = await save.mutateAsync(changes);
    if (failed.length) {
      notify.error('Nicht alles gespeichert', `${failed.length} von ${changes.length} Einstellungen. Bitte erneut versuchen.`);
      setDraft((d) => Object.fromEntries(Object.entries(d).filter(([id]) => failed.includes(Number(id)))));
    } else {
      notify.success('Einstellungen gespeichert', changes.length === 1 ? '1 Einstellung geändert' : `${changes.length} Einstellungen geändert`);
      setDraft({});
    }
  }

  const value = (s: SystemSetting) => (s.id in draft ? draft[s.id]! : s.value);
  const set = (s: SystemSetting) => (v: string) => setDraft((d) => ({ ...d, [s.id]: v }));

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pt-7">
      <PageHeader title="Einstellungen" description="Gelten für das ganze System. Änderungen wirken sofort nach dem Speichern." />

      {isError ? (
        <Card className="mt-6 max-w-[1180px]">
          <EmptyState title="Einstellungen konnten nicht geladen werden" />
        </Card>
      ) : (
        <div className="mt-6 grid max-w-[1180px] items-start gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav aria-label="Abschnitte" className="hidden lg:sticky lg:top-0 lg:block">
            <ul className="grid gap-0.5 text-[13px]">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="block rounded-[8px] px-3 py-1.5 text-muted-foreground hover:bg-primary/5 hover:text-foreground">
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid min-w-0 gap-5 pb-6">
            {isLoading
              ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-56" />)
              : sections.map((sec) => (
                  <Card key={sec.id} id={sec.id} className="scroll-mt-4 p-6" aria-labelledby={`${sec.id}-title`}>
                    <h2 id={`${sec.id}-title`} className="text-[15px] font-semibold">
                      {sec.title}
                    </h2>
                    {sec.intro && <p className="mt-0.5 max-w-[70ch] text-[13px] text-muted-foreground">{sec.intro}</p>}
                    <div className="mt-5 grid gap-x-5 gap-y-4 md:grid-cols-2">
                      {sec.rows.map(({ f, s }) => {
                        const bad = invalid.some((x) => x.s.id === s.id);
                        if (f.kind === 'html')
                          return (
                            <FormField key={s.id} label={f.label} hint={f.hint} className="md:col-span-2">
                              <RichText value={value(s)} onChange={set(s)} minHeight={f.name.includes('Button') ? 60 : 110} />
                            </FormField>
                          );
                        return (
                          <FormField key={s.id} label={f.label} hint={f.hint} error={bad ? 'Bitte eine ganze Zahl eingeben.' : null}>
                            {f.unit ? (
                              <UnitInput unit={f.unit} value={value(s)} onChange={(e) => set(s)(e.target.value)} />
                            ) : (
                              <Input
                                {...noAutofill}
                                type={f.kind === 'email' ? 'email' : f.kind === 'tel' ? 'tel' : 'text'}
                                className={f.kind === 'tel' ? 'num' : undefined}
                                value={value(s)}
                                onChange={(e) => set(s)(e.target.value)}
                              />
                            )}
                          </FormField>
                        );
                      })}
                    </div>
                  </Card>
                ))}
          </div>
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-8 flex items-center justify-between gap-3 glass-dock-bottom [--dock-bg:color-mix(in_oklab,var(--background)_72%,transparent)] shadow-[0_-10px_24px_-18px_rgb(var(--shadow-tint)/0.3)] px-8 py-3">
        <span className="text-[13px] text-muted-foreground" aria-live="polite">
          {dirty ? (changes.length === 1 ? '1 ungespeicherte Änderung' : `${changes.length} ungespeicherte Änderungen`) : 'Alles gespeichert'}
        </span>
        <div className="flex gap-2">
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => setDraft({})}>
              Verwerfen
            </Button>
          )}
          <Button size="sm" onClick={onSave} disabled={!dirty || invalid.length > 0 || save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </div>
      </div>
    </main>
  );
}

/** Zahl mit Einheit dahinter. id und aria-* gehen ans Eingabefeld, damit das Label passt. */
function UnitInput({ unit, ...props }: React.ComponentProps<'input'> & { unit: string }) {
  return (
    <span className="flex items-center gap-2">
      <Input className="num w-28" inputMode="numeric" {...props} />
      <span className="text-[13px] text-muted-foreground">{unit}</span>
    </span>
  );
}
