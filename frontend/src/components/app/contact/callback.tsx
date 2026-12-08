import { useEffect, useState } from 'react';
import { Loader2, PhoneCall } from 'lucide-react';
import { useCallback, useSaveCallback, type RecordKind } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/toaster';
import { Section } from './section';

// Server liefert "dd.mm.YYYY HH:ii", datetime-local braucht "YYYY-MM-DDTHH:ii"
const toLocal = (s: string) => {
  const m = s.match(/^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}` : '';
};

/** Rückruf (im Bestand „Mitarbeitertermin“): nur Admin und Telefonservice. */
export function CallbackSection({ c, kind = 'contact' }: { c: { id: number }; kind?: RecordKind }) {
  const q = useCallback(c.id, true, kind);
  const save = useSaveCallback(c, kind);
  const current = q.data ?? '';
  const [value, setValue] = useState('');
  useEffect(() => setValue(toLocal(current)), [current]);
  const dirty = value !== toLocal(current);

  async function store(v: string) {
    try {
      await save.mutateAsync(v ? v.replace('T', ' ') : '');
      notify.success(v ? 'Rückruf gespeichert' : 'Rückruf entfernt');
    } catch {
      notify.error('Rückruf nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title="Rückruf">
      <div className="flex items-center gap-2">
        <PhoneCall className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Input type="datetime-local" aria-label="Rückruf am" className="num w-[220px]" value={value} onChange={(e) => setValue(e.target.value)} />
        {dirty && value && (
          <Button size="sm" onClick={() => store(value)} disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        )}
        {current && !dirty && (
          <Button variant="ghost" size="sm" onClick={() => store('')} disabled={save.isPending}>
            Entfernen
          </Button>
        )}
      </div>
      {!current && !value && <p className="mt-1.5 text-[13px] text-muted-foreground">Kein Rückruf geplant.</p>}
    </Section>
  );
}
