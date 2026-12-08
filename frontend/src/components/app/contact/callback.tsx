import { useCallback, useSaveCallback, type RecordKind } from '@/api/hooks';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Spinner } from '@/components/ui/spinner';
import { notify } from '@/components/ui/toaster';
import { Section } from './section';

const pad = (n: number) => String(n).padStart(2, '0');

// Server liefert "dd.mm.YYYY HH:ii" und erwartet "YYYY-MM-DD HH:ii"
const fromServer = (s: string) => {
  const m = s.match(/^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5])) : null;
};
const toServer = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Rückruf (im Bestand „Mitarbeitertermin“): nur Admin und Telefonservice. Jede Auswahl speichert sofort. */
export function CallbackSection({ c, kind = 'contact' }: { c: { id: number }; kind?: RecordKind }) {
  const q = useCallback(c.id, true, kind);
  const save = useSaveCallback(c, kind);
  const value = q.data ? fromServer(q.data) : null;

  async function store(d: Date | null) {
    try {
      await save.mutateAsync(d ? toServer(d) : '');
      notify.success(d ? 'Rückruf gespeichert' : 'Rückruf entfernt');
    } catch {
      notify.error('Rückruf nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Rückruf" action={save.isPending ? <Spinner className="text-muted-foreground" label="Speichert" /> : undefined}>
      <DateTimePicker value={value} onChange={store} futureOnly disabled={q.isLoading || save.isPending} aria-label="Rückruf am" placeholder="Rückruf planen" />
    </Section>
  );
}
