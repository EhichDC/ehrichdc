import { useState, type FormEvent } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { useAddNote, useDeleteNote, useTimeline } from '@/api/hooks';
import type { RecordKind } from '@/api/hooks';
import type { Note } from '@/api/types';
import { Avatar } from '@/components/edc/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Textarea } from '@/components/ui/input';
import { FieldHint } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { notify } from '@/components/ui/toaster';
import { formatDate, formatTime, htmlToText, parseDate } from '@/lib/format';
import { Section } from './section';

/** Notizen: Labore zeigen den Namen der Kontaktperson statt des Kontonamens (wie im Bestand). */
const author = (n: Note) => n.user?.lab?.[0]?.labmeta?.contact_person || n.user?.name || 'Unbekannt';

export function NotesSection({
  c,
  noteRef,
  canDelete,
  kind = 'contact',
}: {
  c: { id: number; notes: Note[] };
  noteRef: React.RefObject<HTMLTextAreaElement | null>;
  canDelete: boolean;
  kind?: RecordKind;
}) {
  const add = useAddNote(c.id, kind);
  const del = useDeleteNote(c.id, kind);
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState<Note | null>(null);
  const notes = [...c.notes].sort((a, b) => b.created_at.localeCompare(a.created_at));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await add.mutateAsync(text.trim());
      setText('');
    } catch {
      notify.error('Notiz nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Section title={notes.length ? `Notizen · ${notes.length}` : 'Notizen'}>
      <form onSubmit={submit}>
        <Textarea
          ref={noteRef}
          aria-label="Neue Notiz"
          placeholder="Was wurde besprochen?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e);
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <FieldHint className="mt-0">⌘ + Enter speichert</FieldHint>
          <Button type="submit" size="sm" disabled={!text.trim() || add.isPending}>
            {add.isPending && <Loader2 className="animate-spin" />}
            Notiz speichern
          </Button>
        </div>
      </form>
      <ol className="mt-4 grid gap-3">
        {notes.map((n) => {
          const at = parseDate(n.created_at);
          return (
            <li key={n.id} className="group flex gap-2.5">
              <Avatar name={author(n)} className="mt-0.5 size-7 text-[11px]" />
              <div className="min-w-0 flex-1 rounded-[14px] rounded-tl-[4px] bg-accent/60 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="num text-[13px] leading-[18px] text-muted-foreground">
                  <span className="font-medium text-foreground">{author(n)}</span>
                  {at && ` · ${formatDate(at)}, ${formatTime(at)}`}
                </p>
                {canDelete && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-my-1 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
                    aria-label="Notiz löschen"
                    onClick={() => setConfirm(n)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-line">{htmlToText(n.msg)}</p>
              </div>
            </li>
          );
        })}
        {notes.length === 0 && <li className="text-muted-foreground">Noch keine Notizen.</li>}
      </ol>
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Notiz löschen?"
        confirmLabel="Notiz löschen"
        destructive
        pending={del.isPending}
        onConfirm={async () => {
          try {
            await del.mutateAsync(confirm!.id);
            notify.success('Notiz gelöscht');
            setConfirm(null);
          } catch {
            notify.error('Notiz nicht gelöscht', 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>Die Notiz von {confirm && author(confirm)} wird für alle entfernt.</p>
      </ConfirmDialog>
    </Section>
  );
}

export function TimelineSection({ id, kind = 'contact' }: { id: number; kind?: RecordKind }) {
  const t = useTimeline(id, true, kind);
  return (
    <Section title="Verlauf">
      {t.isLoading && (
        <div className="grid gap-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      )}
      {t.isError && <p className="text-destructive">Verlauf konnte nicht geladen werden.</p>}
      {t.data && t.data.length === 0 && <p className="text-muted-foreground">Noch keine Einträge.</p>}
      {t.data && t.data.length > 0 && (
        <ol className="relative grid gap-3 pl-5 before:absolute before:inset-y-1.5 before:left-[5px] before:w-px before:bg-border">
          {t.data.map((e, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-primary/50" aria-hidden />
              <p>{e.text}</p>
              <p className="num text-[13px] leading-[18px] text-muted-foreground">
                {[e.who, e.when].filter(Boolean).join(' · ')}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
