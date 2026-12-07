import { useMemo, useRef, useState, type FormEvent } from 'react';
import { CalendarPlus, CheckCircle2, Circle, Copy, ExternalLink, Loader2, NotebookPen, Phone, X } from 'lucide-react';
import { useAddNote, useChangePhase, useContact } from '@/api/hooks';
import type { ContactDetail as Detail } from '@/api/types';
import { DsgvoNote } from '@/components/edc/dsgvo-note';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { Badge } from '@/components/ui/badge';
import { Button, Kbd } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { FieldHint } from '@/components/ui/label';
import { useHotkeys } from '@/lib/hotkeys';
import { formatDate, formatDay, formatTime, htmlToText, parseDate } from '@/lib/format';
import type { PhaseId } from '@/lib/phases';
import { DateDialog } from './date-dialog';
import { NoInterestDialog } from './no-interest-dialog';

export function ContactDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: c, isLoading, isError } = useContact(id);

  return (
    <aside aria-label="Kontakt" className="flex h-full w-[520px] shrink-0 flex-col overflow-y-auto p-6 pl-0">
      <Card className="relative flex-1 p-7">
        <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" onClick={onClose} aria-label="Detail schließen">
          <X />
        </Button>
        {isLoading && <DetailSkeleton />}
        {isError && <p className="text-destructive">Kontakt konnte nicht geladen werden.</p>}
        {!isLoading && !isError && !c && <p className="text-muted-foreground">Dieser Kontakt ist für Ihr Konto nicht sichtbar.</p>}
        {c && <DetailBody key={c.id} c={c} />}
      </Card>
    </aside>
  );
}

function DetailBody({ c }: { c: Detail }) {
  const m = c.patientmeta;
  const name = m?.name?.trim() || 'Ohne Namen';
  const phone = m?.tel || m?.mobile || '';
  const created = parseDate(c.created_at);

  const changePhase = useChangePhase(c.id);
  const [dateOpen, setDateOpen] = useState(false);
  const [noInterestOpen, setNoInterestOpen] = useState(false);
  const callRef = useRef<HTMLAnchorElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);

  const keys = useMemo(
    () => ({
      a: () => callRef.current?.click(),
      t: () => setDateOpen(true),
      n: () => noteRef.current?.focus(),
    }),
    [],
  );
  useHotkeys(keys, !dateOpen && !noInterestOpen);

  const now = new Date();
  const upcoming = c.dates
    .map((d) => ({ ...d, at: parseDate(d.date) }))
    .filter((d) => d.at && d.at >= now)
    .sort((a, b) => a.at!.getTime() - b.at!.getTime());
  const openTasks = c.tasks.filter((t) => !t.completed_at);

  function selectPhase(p: PhaseId) {
    if (p !== c.phase) changePhase.mutate(p);
  }

  return (
    <>
      <header className="pr-10">
        <h2 className="text-[28px] font-[650] leading-[34px] tracking-[-0.02em]">{name}</h2>
        <p className="mt-1 text-muted-foreground">
          {[m?.zip && m?.city ? `${m.zip} ${m.city}` : m?.city, created && `Anfrage vom ${formatDate(created)}`, c.lab?.name]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {!c.confirmed && (
          <Badge variant="due" className="mt-3">
            Noch nicht bestätigt
          </Badge>
        )}
      </header>

      <section aria-label="Telefon" className="mt-6">
        {phone ? (
          <div className="flex items-center gap-2">
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="num text-[30px] font-bold leading-9 tracking-[-0.01em] hover:text-primary-dark">
              {phone}
            </a>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Nummer kopieren"
              onClick={() => navigator.clipboard.writeText(phone).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}
            >
              {copied ? <CheckCircle2 className="text-success" /> : <Copy />}
            </Button>
          </div>
        ) : (
          <p className="text-highlight-ink">Keine Telefonnummer hinterlegt.</p>
        )}
        {m?.tel && m?.mobile && <p className="num mt-0.5 text-muted-foreground">Mobil {m.mobile}</p>}
        {m?.email && <p className="mt-0.5 truncate text-muted-foreground">{m.email}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild>
            <a ref={callRef} href={phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined} aria-disabled={!phone}>
              <Phone /> Anrufen <Kbd>A</Kbd>
            </a>
          </Button>
          <Button variant="outline" onClick={() => setDateOpen(true)}>
            <CalendarPlus /> Termin eintragen <Kbd>T</Kbd>
          </Button>
          <Button variant="outline" title="Notiz schreiben (N)" onClick={() => noteRef.current?.focus()}>
            <NotebookPen /> Notiz
          </Button>
        </div>
      </section>

      <section aria-label="Phase" className="mt-7">
        <PhaseProgress phase={c.phase} onSelect={selectPhase} disabled={changePhase.isPending} />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[13px] text-muted-foreground" role="status">
            {changePhase.isPending ? 'Wird gespeichert …' : changePhase.isError ? 'Phase nicht gespeichert – bitte erneut versuchen.' : 'Stufe anklicken, um die Phase zu ändern.'}
          </span>
          {c.phase !== 6 && (
            <Button variant="ghost" size="sm" onClick={() => setNoInterestOpen(true)}>
              Kein Interesse
            </Button>
          )}
        </div>
      </section>

      {(upcoming.length > 0 || openTasks.length > 0) && (
        <section aria-label="Anstehend" className="mt-6 grid gap-3">
          {upcoming.map((d) => (
            <div key={d.id} className="flex items-center gap-3">
              <Badge variant="ok">Termin</Badge>
              <span className="num">
                {formatDay(d.at!)}, {formatTime(d.at!)}
              </span>
              {d.text && d.text !== '...' && <span className="truncate text-muted-foreground">{d.text}</span>}
            </div>
          ))}
          {openTasks.length > 0 && (
            <ul className="grid gap-1.5">
              {openTasks.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center gap-2.5">
                  <Circle className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <span>{t.title}</span>
                </li>
              ))}
              {openTasks.length > 5 && <li className="pl-6.5 text-muted-foreground">und {openTasks.length - 5} weitere Aufgaben</li>}
            </ul>
          )}
        </section>
      )}

      <DsgvoNote
        className="mt-6"
        acceptedAt={c.accepted_dsgvo_at}
        deletionAt={c.estimated_deletation_at}
        requestedDeletionAt={c.requested_deletation_at}
      />

      <Notes c={c} noteRef={noteRef} />

      <a href={`/app/kontakt/${c.id}`} className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-primary-dark hover:underline">
        Im bisherigen CRM öffnen <ExternalLink className="size-3.5" />
      </a>

      <DateDialog open={dateOpen} onOpenChange={setDateOpen} contactId={c.id} name={name} />
      <NoInterestDialog
        open={noInterestOpen}
        onOpenChange={setNoInterestOpen}
        name={name}
        confirmed={!!c.confirmed}
        pending={changePhase.isPending}
        onConfirm={() => changePhase.mutate(6, { onSuccess: () => setNoInterestOpen(false) })}
      />
    </>
  );
}

function Notes({ c, noteRef }: { c: Detail; noteRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const add = useAddNote(c.id);
  const [text, setText] = useState('');
  const notes = [...c.notes].sort((a, b) => b.created_at.localeCompare(a.created_at));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await add.mutateAsync(text.trim());
    setText('');
  }

  return (
    <section aria-label="Notizen" className="mt-7">
      <h3 className="text-lg font-semibold leading-6 tracking-[-0.015em]">Notizen</h3>
      <form onSubmit={submit} className="mt-3">
        <Textarea
          ref={noteRef}
          placeholder="Was wurde besprochen?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e);
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <FieldHint className="mt-0" error={add.isError}>
            {add.isError ? 'Notiz wurde nicht gespeichert.' : '⌘ + Enter speichert'}
          </FieldHint>
          <Button type="submit" size="sm" disabled={!text.trim() || add.isPending}>
            {add.isPending && <Loader2 className="animate-spin" />}
            Notiz speichern
          </Button>
        </div>
      </form>
      <ol className="mt-4 grid gap-4">
        {notes.map((n) => {
          const at = parseDate(n.created_at);
          return (
            <li key={n.id} className="border-t border-border/80 pt-3">
              <p className="num text-[13px] leading-[18px] text-muted-foreground">
                {n.user?.name ?? 'Unbekannt'}
                {at && ` · ${formatDate(at)}, ${formatTime(at)}`}
              </p>
              <p className="mt-1 whitespace-pre-line">{htmlToText(n.msg)}</p>
            </li>
          );
        })}
        {notes.length === 0 && <li className="text-muted-foreground">Noch keine Notizen.</li>}
      </ol>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Lädt">
      <div className="h-8 w-2/3 rounded-sm bg-muted" />
      <div className="mt-3 h-4 w-1/2 rounded-sm bg-muted" />
      <div className="mt-8 h-9 w-1/2 rounded-sm bg-muted" />
      <div className="mt-8 h-6 w-full rounded-sm bg-muted" />
    </div>
  );
}
