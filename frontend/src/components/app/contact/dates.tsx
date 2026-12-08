import { useState } from 'react';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { useDeleteDate, type RecordKind } from '@/api/hooks';
import type { PatientDate } from '@/api/types';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { notify } from '@/components/ui/toaster';
import { formatDay, formatTime, parseDate } from '@/lib/format';
import { dentistPhaseLabel } from '@/lib/phases';
import { cn } from '@/lib/utils';
import { Section } from './section';

export function DatesSection({ c, onAdd, kind = 'contact' }: { c: { id: number; dates: PatientDate[] }; onAdd: () => void; kind?: RecordKind }) {
  const del = useDeleteDate(c.id, kind);
  const [confirm, setConfirm] = useState<PatientDate | null>(null);
  const now = Date.now();
  const dates = c.dates
    .map((d) => ({ ...d, at: parseDate(d.date), until: parseDate(d.end ?? null) }))
    .filter((d) => d.at)
    .sort((a, b) => b.at!.getTime() - a.at!.getTime());

  return (
    <Section
      title="Termine"
      action={
        <Button variant="ghost" size="sm" onClick={onAdd}>
          <CalendarPlus /> Termin eintragen
        </Button>
      }
    >
      {dates.length === 0 ? (
        <p className="text-muted-foreground">Noch kein Termin.</p>
      ) : (
        <ul className="grid gap-1">
          {dates.map((d) => {
            const past = d.at!.getTime() < now;
            return (
              <li key={d.id} className={cn('group flex items-center gap-3 rounded-md py-1 pl-1', past && 'text-muted-foreground')}>
                <span className={cn('size-2 shrink-0 rounded-full', past ? 'bg-border' : 'bg-success')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <span className="num font-medium">
                    {formatDay(d.at!)}, {formatTime(d.at!)}
                    {d.until && d.until > d.at! && `–${formatTime(d.until)}`}
                  </span>
                  {kind === 'dentist' && d.phase ? (
                    <span className="ml-2 text-[13px] text-muted-foreground">{dentistPhaseLabel(d.phase)}</span>
                  ) : (
                    d.phase_label && <span className="ml-2 text-[13px] text-muted-foreground">{d.phase_label}</span>
                  )}
                  {d.text && d.text !== '...' && <p className="truncate text-[13px] text-muted-foreground">{d.text}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
                  aria-label={`Termin am ${formatDay(d.at!)} löschen`}
                  onClick={() => setConfirm(d)}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Termin löschen?"
        confirmLabel="Termin löschen"
        destructive
        pending={del.isPending}
        onConfirm={async () => {
          try {
            await del.mutateAsync(confirm!.id);
            notify.success('Termin gelöscht');
            setConfirm(null);
          } catch {
            notify.error('Termin nicht gelöscht', 'Bitte erneut versuchen.');
          }
        }}
      >
        {confirm && (
          <>
            <p>
              Der Termin am <b>{formatDay(parseDate(confirm.date)!)} um {formatTime(parseDate(confirm.date)!)}</b> wird entfernt.
            </p>
            <p>{kind === 'dentist' ? 'Die Praxis' : 'Der Patient'} bekommt dazu keine Nachricht.</p>
          </>
        )}
      </ConfirmDialog>
    </Section>
  );
}
