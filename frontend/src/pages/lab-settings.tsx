import { useMemo, useState, type FormEvent } from 'react';
import { CalendarOff, Check, ChevronRight, Loader2, Plus, Trash2, X } from 'lucide-react';
import { ForbiddenError, WEEKDAYS, useAccess, useLabSettingActions, useLabSettings, type LabSettingItem, type LabWithSettings, type Timeframe } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { DateRangePicker, TimeSelect } from '@/components/ui/date-time-picker';
import { Skeleton } from '@/components/ui/skeleton';
import { notify } from '@/components/ui/toaster';

const dayFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const hhmm = (t: string) => t.slice(0, 5);
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
};

/** Zeitfenster für Termine, Termindauer und freigehaltene Tage des eigenen Labors. */
export function LabSettingsPage() {
  const access = useAccess()!;
  const { data: lab, isLoading, isError } = useLabSettings();

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader title="Termin-Einstellungen" description={lab?.name ?? (isLoading ? 'Lädt …' : undefined)} />
      {isLoading ? (
        <div className="mt-6 grid max-w-[1180px] gap-5 lg:grid-cols-2">
          <Skeleton className="h-[360px]" />
          <Skeleton className="h-[360px]" />
        </div>
      ) : isError ? (
        <Card className="mt-6 max-w-[1180px]">
          <EmptyState title="Einstellungen konnten nicht geladen werden" />
        </Card>
      ) : !lab ? (
        <Card className="mt-6 max-w-[1180px]">
          <EmptyState title="Keine Termin-Einstellungen">Für dieses Labor gibt es keine Termin-Einstellungen.</EmptyState>
        </Card>
      ) : (
        <div className="mt-6 grid max-w-[1180px] items-start gap-5 lg:grid-cols-2">
          <div className="grid gap-5">
            <Timeframes lab={lab} isOwner={access.ownsLab} />
            <ValueSettings lab={lab} canEdit={access.ownsLab && Number(lab.membership) === 1} />
          </div>
          <ExcludedDays lab={lab} />
        </div>
      )}
    </main>
  );
}

function Timeframes({ lab, isOwner }: { lab: LabWithSettings; isOwner: boolean }) {
  const { addTimeframe, removeTimeframe } = useLabSettingActions(lab.id);
  const [adding, setAdding] = useState<{ day: number; from: string; to: string; error?: string } | null>(null);
  const byDay = useMemo(() => {
    const m = new Map<number, Timeframe[]>();
    for (const t of lab.timeframes) m.set(Number(t.day_of_week), [...(m.get(Number(t.day_of_week)) ?? []), t]);
    for (const list of m.values()) list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return m;
  }, [lab.timeframes]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!adding) return;
    if (!adding.from || !adding.to) return setAdding({ ...adding, error: 'Bitte Beginn und Ende angeben.' });
    if (adding.from >= adding.to) return setAdding({ ...adding, error: 'Das Ende muss nach dem Beginn liegen.' });
    try {
      await addTimeframe.mutateAsync({ day: adding.day, startTime: adding.from, endTime: adding.to });
      notify.success('Zeitraum gespeichert', `${WEEKDAYS[adding.day]} ${adding.from}–${adding.to} Uhr`);
      setAdding(null);
    } catch (err) {
      notify.error('Zeitraum nicht gespeichert', err instanceof ForbiddenError ? 'Nur der Hauptnutzer des Labors kann Zeiträume ändern.' : 'Bitte erneut versuchen.');
    }
  }

  async function remove(t: Timeframe) {
    try {
      await removeTimeframe.mutateAsync(t.id);
      notify.success('Zeitraum gelöscht', `${WEEKDAYS[t.day_of_week]} ${hhmm(t.startTime)}–${hhmm(t.endTime)} Uhr`);
    } catch (err) {
      notify.error('Zeitraum nicht gelöscht', err instanceof ForbiddenError ? 'Nur der Hauptnutzer des Labors kann Zeiträume ändern.' : 'Bitte erneut versuchen.');
    }
  }

  return (
    <Card className="p-6" aria-labelledby="tf-title">
      <h2 id="tf-title" className="text-[15px] font-semibold">
        Zeiträume für Termine
      </h2>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {isOwner ? 'An diesen Zeiten lassen sich Termine im Kalender buchen.' : 'An diesen Zeiten lassen sich Termine buchen. Ändern kann sie nur der Hauptnutzer des Labors.'}
      </p>
      <ul className="mt-4 divide-y divide-[var(--control-line)]">
        {Object.entries(WEEKDAYS).map(([d, name]) => {
          const day = Number(d);
          const frames = byDay.get(day) ?? [];
          const open = adding?.day === day;
          return (
            <li key={day} className="py-2.5">
              <div className="flex min-h-8 flex-wrap items-center gap-2">
                <span className="w-24 shrink-0 text-sm font-medium">{name}</span>
                {frames.length === 0 && !open && <span className="text-[13px] text-muted-foreground">keine Termine</span>}
                {frames.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-0.5 rounded-full bg-muted py-0.5 pl-3 pr-0.5 text-sm tabular-nums">
                    {hhmm(t.startTime)}–{hhmm(t.endTime)}
                    {isOwner ? (
                      <Button variant="ghost" size="icon-sm" className="size-7 rounded-full" aria-label={`${name} ${hhmm(t.startTime)} bis ${hhmm(t.endTime)} löschen`} onClick={() => remove(t)}>
                        <X />
                      </Button>
                    ) : (
                      <span className="w-2.5" />
                    )}
                  </span>
                ))}
                {isOwner && !open && (
                  <Button variant="ghost" size="sm" className="ml-auto" aria-label={`Zeitraum am ${name} hinzufügen`} onClick={() => setAdding({ day, from: '08:00', to: '16:00' })}>
                    <Plus /> Zeitraum
                  </Button>
                )}
              </div>
              {open && (
                <form onSubmit={submit} noValidate className="mt-2 flex flex-wrap items-end gap-2 pl-0 sm:pl-[104px]">
                  <FormField label="Von">
                    <TimeSelect value={adding.from} onChange={(t) => setAdding({ ...adding, from: t, error: undefined })} className="w-[120px]" />
                  </FormField>
                  <FormField label="Bis">
                    <TimeSelect value={adding.to} onChange={(t) => setAdding({ ...adding, to: t, error: undefined })} className="w-[120px]" />
                  </FormField>
                  <Button type="submit" variant="outline" disabled={addTimeframe.isPending}>
                    {addTimeframe.isPending ? <Loader2 className="animate-spin" /> : <Check />}
                    Speichern
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setAdding(null)}>
                    Abbrechen
                  </Button>
                  {adding.error && (
                    <p role="alert" className="basis-full text-[13px] text-destructive">
                      {adding.error}
                    </p>
                  )}
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ValueSettings({ lab, canEdit }: { lab: LabWithSettings; canEdit: boolean }) {
  const settings = lab.settings.filter((s) => s.name !== 'excluded_day');
  if (!settings.length) return null;
  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold">Termine</h2>
      {!canEdit && <p className="mt-0.5 text-[13px] text-muted-foreground">Ändern lässt sich das nur beim Hauptnutzer eines Labors mit Kontaktverwaltung.</p>}
      <div className="mt-4 grid gap-4">
        {settings.map((s) => (
          <SettingField key={`${s.id}-${s.value}`} setting={s} labId={lab.id} disabled={!canEdit} />
        ))}
      </div>
    </Card>
  );
}

function SettingField({ setting, labId, disabled }: { setting: LabSettingItem; labId: number; disabled: boolean }) {
  const { saveSetting } = useLabSettingActions(labId);
  const [v, setV] = useState(setting.value ?? '');
  const label = setting.name === 'default_date_duration' ? 'Dauer eines Termins' : setting.description || setting.name;
  const invalid = !/^\d+$/.test(v.trim()) || Number(v) < 5 ? 'Bitte eine Zahl ab 5 eingeben.' : null;

  async function commit() {
    if (v.trim() === (setting.value ?? '') || invalid) return;
    try {
      await saveSetting.mutateAsync({ id: setting.id, value: v.trim() });
      notify.success('Gespeichert', `${label}: ${v.trim()} Minuten`);
    } catch {
      notify.error('Nicht gespeichert', 'Bitte erneut versuchen.');
      setV(setting.value ?? '');
    }
  }

  return (
    <FormField label={label} hint={setting.description && setting.name !== 'default_date_duration' ? undefined : 'In Minuten, gilt für neue Termine'} error={v !== (setting.value ?? '') ? invalid : null}>
      <Input
        value={v}
        disabled={disabled}
        inputMode="numeric"
        className="w-[120px]"
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit())}
      />
    </FormField>
  );
}

type Block = { from: string; to: string; ids: number[] };

function ExcludedDays({ lab }: { lab: LabWithSettings }) {
  const { excludeDays, removeSettings } = useLabSettingActions(lab.id);
  const [from, setFrom] = useState('');
  const [till, setTill] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Block | null>(null);
  const today = isoDay(new Date());

  // Aufeinanderfolgende Tage zu Zeiträumen zusammenfassen
  const blocks = useMemo(() => {
    const days = lab.settings.filter((s) => s.name === 'excluded_day' && s.value).sort((a, b) => a.value!.localeCompare(b.value!));
    const out: Block[] = [];
    for (const s of days) {
      const last = out.at(-1);
      const next = last && isoDay(new Date(parseIso(last.to).getTime() + 36 * 3600 * 1000));
      if (last && (s.value === next || s.value === last.to)) {
        last.to = s.value!;
        last.ids.push(s.id);
      } else out.push({ from: s.value!, to: s.value!, ids: [s.id] });
    }
    return out;
  }, [lab.settings]);
  const upcoming = blocks.filter((b) => b.to >= today);
  const past = blocks.filter((b) => b.to < today);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!from) return setError('Bitte den ersten Tag wählen.');
    if (till && till < from) return setError('Der letzte Tag liegt vor dem ersten.');
    setError(null);
    try {
      await excludeDays.mutateAsync({ from, till: till && till !== from ? till : undefined });
      notify.success('Tage freigehalten', label({ from, to: till || from, ids: [] }));
      setFrom('');
      setTill('');
    } catch {
      notify.error('Nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Card className="p-6" aria-labelledby="ex-title">
      <h2 id="ex-title" className="text-[15px] font-semibold">
        Termine freihalten
      </h2>
      <p className="mt-0.5 text-[13px] text-muted-foreground">An diesen Tagen werden keine Termine vergeben, z. B. für Urlaub oder Betriebsferien.</p>

      <form onSubmit={submit} noValidate className="mt-4 flex flex-wrap items-end gap-2">
        <FormField label="Tag oder Zeitraum">
          <DateRangePicker
            value={{ from, to: till }}
            min={today}
            placeholder="Tage wählen"
            onChange={(r) => (setFrom(r.from), setTill(r.to), setError(null))}
          />
        </FormField>
        <Button type="submit" variant="outline" disabled={excludeDays.isPending}>
          {excludeDays.isPending ? <Loader2 className="animate-spin" /> : <CalendarOff />}
          Freihalten
        </Button>
        <p className="basis-full text-[12.5px] text-muted-foreground">Für einen einzelnen Tag nur diesen anklicken, für einen Zeitraum ersten und letzten Tag.</p>
        {error && (
          <p role="alert" className="basis-full text-[13px] text-destructive">
            {error}
          </p>
        )}
      </form>

      <div className="mt-5 border-t border-[var(--control-line)] pt-4">
        {upcoming.length ? (
          <ul aria-label="Freigehaltene Tage" className="grid gap-1">
            {upcoming.map((b) => (
              <BlockRow key={b.from} block={b} onDelete={() => setDeleting(b)} />
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">Keine freigehaltenen Tage geplant.</p>
        )}
        {past.length > 0 && (
          <Collapsible className="mt-2">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="group -ml-2 text-muted-foreground">
                <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
                Vergangene ({past.length})
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul aria-label="Vergangene freigehaltene Tage" className="mt-1 grid gap-1 opacity-70">
                {[...past].reverse().map((b) => (
                  <BlockRow key={b.from} block={b} onDelete={() => setDeleting(b)} />
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Wieder freigeben?"
        confirmLabel="Freigeben"
        pending={removeSettings.isPending}
        onConfirm={async () => {
          try {
            await removeSettings.mutateAsync(deleting!.ids);
            notify.success('Tage freigegeben', label(deleting!));
            setDeleting(null);
          } catch {
            notify.error('Nicht freigegeben', 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>{deleting && `${label(deleting)}: An diesen Tagen lassen sich wieder Termine vergeben.`}</p>
      </ConfirmDialog>
    </Card>
  );
}

const label = (b: Block) => {
  const a = dayFmt.format(parseIso(b.from));
  if (b.from === b.to) return a;
  const n = Math.round((parseIso(b.to).getTime() - parseIso(b.from).getTime()) / 86400000) + 1;
  return `${a} – ${dayFmt.format(parseIso(b.to))} (${n} Tage)`;
};

function BlockRow({ block, onDelete }: { block: Block; onDelete: () => void }) {
  return (
    <li className="group flex items-center gap-3 rounded-[12px] px-2 py-1.5 hover:bg-primary/4">
      <CalendarOff className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="flex-1 text-sm tabular-nums">{label(block)}</span>
      <Button variant="ghost" size="icon-sm" className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100" aria-label={`${label(block)} wieder freigeben`} onClick={onDelete}>
        <Trash2 />
      </Button>
    </li>
  );
}
