import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Archive, ArchiveRestore, BadgeCheck, CalendarPlus, CheckCircle2, Copy, ExternalLink, FileText, Loader2, Lock, Maximize2, Minimize2, MoreHorizontal,
  NotebookPen, Paperclip, Pencil, Phone, Printer, Trash2, Upload, X,
} from 'lucide-react';
import {
  releaseDentistLock, realBirthday, useAccess, useChangeDentistPhase, useCurrentUser, useDentist, useDentistListActions, useDentistLock,
  useUpdateDentist, type DentistDetail as Detail, type DentistMetaFull,
} from '@/api/hooks';
import { upload } from '@/api/client';
import type { YesNo } from '@/api/types';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { RecordNav, type RecordNavProps } from '@/components/edc/record-nav';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, Kbd } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { detailColumns, useDetailExpand } from './record-workspace';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { FormField } from '@/components/ui/form-field';
import { Input, Textarea } from '@/components/ui/input';
import { DateField } from '@/components/ui/date-time-picker';
import { Label } from '@/components/ui/label';
import { Segmented } from '@/components/ui/segmented';
import { Sheet, SheetClose, SheetContent } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/components/ui/toaster';
import { formatDate, formatTime, parseDate } from '@/lib/format';
import { useHotkeys } from '@/lib/hotkeys';
import { cn } from '@/lib/utils';
import { DENTIST_NO_INTEREST, DENTIST_PHASES, dentistPhaseLabel } from '@/lib/phases';
import { ANSWER_OPTIONS as OPTIONS, DENTIST_QUESTIONS as QUESTIONS } from '@/lib/questions';
import { useQueryClient } from '@tanstack/react-query';
import { CallbackSection } from './contact/callback';
import { DatesSection } from './contact/dates';
import { NotesSection, TimelineSection } from './contact/history';
import { Section } from './contact/section';
import { TasksSection } from './contact/tasks';
import { DentistPrint } from './contact/print';
import { DateDialog } from './date-dialog';

const STEPS = DENTIST_PHASES.slice(0, 6).map((label, i) => ({ id: i + 1, label }));

export function DentistDetail({ id, onClose, nav, className }: { id: number; onClose: () => void; nav?: RecordNavProps; className?: string }) {
  const { data: d, isLoading, isError } = useDentist(id);

  return (
    <aside aria-label="Zahnarzt" className={cn('@container flex h-full min-w-0 shrink-0 flex-col', className ?? 'w-[540px]')}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {isLoading && (
          <div className="p-6">
            <DetailSkeleton />
          </div>
        )}
        {isError && <p className="p-6 text-destructive">Zahnarzt konnte nicht geladen werden.</p>}
        {!isLoading && !isError && !d && <p className="p-6 pr-16 text-muted-foreground">Dieser Zahnarzt ist gelöscht oder für Ihr Konto nicht sichtbar.</p>}
        {d && <DetailBody key={d.id} d={d} onClose={onClose} nav={nav} />}
        {!d && (
          <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" onClick={onClose} aria-label="Detail schließen">
            <X />
          </Button>
        )}
      </div>
    </aside>
  );
}

type DialogName = 'date' | 'noInterest' | 'edit' | 'delete' | 'approve' | null;

function DetailBody({ d, onClose, nav }: { d: Detail; onClose: () => void; nav?: RecordNavProps }) {
  const access = useAccess()!;
  const expand = useDetailExpand();
  const cols = detailColumns(!!expand?.expanded);
  const { data: me } = useCurrentUser();
  const m = d.dentistmeta;
  const praxis = m.praxisname?.trim() || m.name?.trim() || 'Ohne Namen';
  const phone = m.tel || m.mobile || '';
  const created = parseDate(d.created_at);
  const confirmed = Number(d.confirmed) === 1;
  const archived = Number(d.archived) === 1;

  const isStaff = access.isAdmin || access.roles.has('user');
  const canDelete = access.isAdmin || access.isLab || access.isCrmUser;
  const showDates = isStaff || access.isLab;
  const showCallback = isStaff && [1, 4].includes(d.lab?.membership ?? -1);
  const canSeeEmail = confirmed || isStaff;

  const changePhase = useChangeDentistPhase(d.id);
  const [celebrate, setCelebrate] = useState(0);
  const update = useUpdateDentist(d);
  const { remove } = useDentistListActions();
  const [dialog, setDialog] = useState<DialogName>(null);
  const [tab, setTab] = useState('overview');
  const [feed, setFeed] = useState<'all' | 'notes' | 'system'>('all');
  const callRef = useRef<HTMLAnchorElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const lock = useDentistLock(d.id, me!.id);
  const lockedBy = lock.data && lock.data.user_id !== me!.id ? lock.data : null;
  const [override, setOverride] = useState(false);
  const mine = lock.data?.user_id === me!.id;
  useEffect(() => () => void (mine && releaseDentistLock(d.id)), [mine, d.id]);

  const focusNote = () => {
    setTab('history');
    setFeed((f) => (f === 'system' ? 'all' : f));
    setTimeout(() => noteRef.current?.focus(), 30);
  };
  const keys = useMemo(
    () => ({ a: () => callRef.current?.click(), t: () => showDates && setDialog('date'), n: focusNote, e: () => setDialog('edit') }),
    [showDates],
  );
  const locked = !!lockedBy && !override;
  useHotkeys(keys, dialog === null && !locked);

  const fail = () => notify.error('Nicht gespeichert', 'Bitte erneut versuchen.');
  const selectPhase = (p: number) =>
    p !== d.phase &&
    changePhase.mutate(p, {
      onSuccess: () => {
        // Letzte Stufe: kleiner Erfolgsmoment statt der üblichen Bestätigung
        if (p === STEPS[STEPS.length - 1]!.id) {
          setCelebrate((n) => n + 1);
          notify.celebrate(`${praxis} ist jetzt ${dentistPhaseLabel(p)}`, `Stufe ${STEPS.length} von ${STEPS.length} erreicht.`);
        } else notify.success('Stufe geändert', dentistPhaseLabel(p));
      },
      onError: fail,
    });

  function toggleArchive() {
    const to = archived ? 0 : 1;
    update.mutate({ archived: to }, { onSuccess: () => notify.success(to ? 'Zahnarzt archiviert' : 'Zahnarzt aus dem Archiv geholt'), onError: fail });
  }

  const meta = [[m.zip, m.city].filter(Boolean).join(' ') || null, created && `angelegt am ${formatDate(created)}`, isStaff ? (d.lab?.name ?? 'ohne Labor') : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <header
        className={cn(
          'relative z-[2] shrink-0 px-6 pb-5 pt-3 transition-shadow duration-200',
          scrolled && 'shadow-[0_8px_16px_-12px_rgba(0,0,0,0.18)]',
        )}
      >
        <div className="-mx-2 mb-2 flex min-h-8 items-center justify-between gap-2">
          {nav ? <RecordNav {...nav} /> : <span />}
          <div className="flex gap-1">
            {expand && (
              <Tooltip content={expand.expanded ? 'Verkleinern' : 'Groß anzeigen'} side="bottom">
                <Button variant="ghost" size="icon-sm" aria-label={expand.expanded ? 'Verkleinern' : 'Groß anzeigen'} aria-pressed={expand.expanded} onClick={expand.toggle}>
                  {expand.expanded ? <Minimize2 /> : <Maximize2 />}
                </Button>
              </Tooltip>
            )}
            <Tooltip content={<>Praxisdaten bearbeiten <Kbd className="ml-1">E</Kbd></>} side="bottom">
              <Button variant="ghost" size="icon-sm" aria-label="Praxisdaten bearbeiten" onClick={() => setDialog('edit')}>
                <Pencil />
              </Button>
            </Tooltip>
            <Tooltip content="Drucken" side="bottom">
              <Button variant="ghost" size="icon-sm" aria-label="Drucken" onClick={() => window.print()}>
                <Printer />
              </Button>
            </Tooltip>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Weitere Aktionen">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="min-w-[240px]">
                <DropdownMenuItem onSelect={() => setDialog('edit')}>
                  <Pencil /> Praxisdaten bearbeiten <Kbd className="ml-auto">E</Kbd>
                </DropdownMenuItem>
                {!confirmed && (
                  <DropdownMenuItem onSelect={() => setDialog('approve')}>
                    <BadgeCheck /> Zahnarzt bestätigen …
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={toggleArchive}>
                  {archived ? <ArchiveRestore /> : <Archive />}
                  {archived ? 'Aus dem Archiv holen' : 'Archivieren'}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 50)}>
                  <Printer /> Drucken
                </DropdownMenuItem>
                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive onSelect={() => setDialog('delete')}>
                      <Trash2 /> Zahnarzt löschen …
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Detail schließen">
              <X />
            </Button>
          </div>
        </div>

        <h2 className="font-display text-[22px] font-semibold leading-7 tracking-[-0.01em]">{praxis}</h2>
        {m.praxisname && m.name && <p className="mt-0.5 font-medium">{[m.salutation, m.name].filter(Boolean).join(' ')}</p>}
        <p className="mt-1 text-muted-foreground">{meta}</p>
        {(!confirmed || archived) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {!confirmed && (
              <button type="button" onClick={() => setDialog('approve')} className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                <Badge variant="due">Noch nicht bestätigt · bestätigen</Badge>
              </button>
            )}
            {archived && <Badge variant="neutral">Archiviert</Badge>}
          </div>
        )}

        {!locked && (
          <>
            <section aria-label="Erreichbarkeit" className="mt-5">
              {phone ? (
                <div className="flex items-center gap-2">
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="num text-xl font-semibold tracking-tight hover:text-primary">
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
              {m.tel && m.mobile && <p className="num mt-0.5 text-muted-foreground">Mobil {m.mobile}</p>}
              {m.email && canSeeEmail && (
                <a href={`mailto:${m.email}`} className="mt-0.5 block truncate text-muted-foreground hover:text-primary-dark hover:underline">
                  {m.email}
                </a>
              )}
              {m.email && !canSeeEmail && <p className="mt-0.5 text-muted-foreground">E-Mail sichtbar nach Bestätigung</p>}
              {m.street && <p className="mt-0.5 text-muted-foreground">{m.street}</p>}
              {m.website && <Website url={m.website} />}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild>
                  <a ref={callRef} href={phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined} aria-disabled={!phone}>
                    <Phone /> Anrufen <Kbd>A</Kbd>
                  </a>
                </Button>
                {showDates && (
                  <Button variant="outline" onClick={() => setDialog('date')}>
                    <CalendarPlus /> Termin <Kbd>T</Kbd>
                  </Button>
                )}
                <Button variant="outline" title="Notiz schreiben (N)" onClick={focusNote}>
                  <NotebookPen /> Notiz
                </Button>
              </div>
            </section>

            <section aria-label="Kundenstufe" className="mt-6">
              <PhaseProgress
                phase={d.phase}
                steps={STEPS}
                labelOf={dentistPhaseLabel}
                onSelect={selectPhase}
                celebrate={celebrate}
                disabled={changePhase.isPending}
                aside={
                  changePhase.isPending ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
                      <Spinner /> Speichert
                    </span>
                  ) : (
                    d.phase !== DENTIST_NO_INTEREST && (
                      <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setDialog('noInterest')}>
                        Kein Interesse
                      </Button>
                    )
                  )
                }
              />
            </section>
          </>
        )}
      </header>

      <ScrollArea className="min-h-0 flex-1" onViewportScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}>
        <div className="px-6 pb-6 pt-5">
          {locked ? (
            <Alert variant="due" role="alert">
              <Lock />
              <AlertTitle>{lockedBy!.user?.name ?? 'Jemand anderes'} arbeitet gerade an diesem Zahnarzt</AlertTitle>
              <AlertDescription>
                Geöffnet um {formatTime(parseDate(lockedBy!.created_at)!)} Uhr, zuletzt aktiv {formatTime(parseDate(lockedBy!.updated_at)!)} Uhr. Bitte kurz abstimmen.
                <Button variant="outline" size="sm" className="mt-3 block" onClick={() => setOverride(true)}>
                  Trotzdem bearbeiten
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <Tabs value={tab} onValueChange={setTab} className={cols.root}>
              <TabsList className={cn('w-full', cols.list)}>
                <TabsTrigger value="overview" className="flex-1">Überblick</TabsTrigger>
                <TabsTrigger value="questions" className="flex-1">Fragen</TabsTrigger>
                <TabsTrigger value="history" className="flex-1">
                  Verlauf{d.notes.length ? <span className="num text-muted-foreground">{d.notes.length}</span> : null}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" forceMount={cols.forceMount} className={cn('mt-4 grid gap-3', cols.grid)}>
                {showDates && <DatesSection c={d} kind="dentist" onAdd={() => setDialog('date')} />}
                {showCallback && <CallbackSection c={d} kind="dentist" />}
                <TasksSection c={d} kind="dentist" canDelete={access.isAdmin || access.isLab} />
                {(isStaff || access.isLab) && <Documents d={d} />}
                <PracticeFacts d={d} />
              </TabsContent>

              <TabsContent value="questions" forceMount={cols.forceMount} className={cn('mt-5', cols.block)}>
                <h3 className={cols.heading}>Fragen</h3>
                <Questions d={d} />
              </TabsContent>

              <TabsContent value="history" forceMount={cols.forceMount} className={cn('mt-5 grid gap-5', cols.grid)}>
                <h3 className={cn(cols.heading, '-mb-2')}>Verlauf</h3>
                <Segmented
                  aria-label="Verlauf filtern"
                  className="justify-self-start"
                  value={feed}
                  onChange={setFeed}
                  options={[
                    { value: 'all', label: 'Alle' },
                    { value: 'notes', label: 'Notizen' },
                    { value: 'system', label: 'Änderungen' },
                  ]}
                />
                {feed !== 'system' && <NotesSection c={d} kind="dentist" noteRef={noteRef} canDelete={access.isAdmin} />}
                {feed !== 'notes' && <TimelineSection id={d.id} kind="dentist" />}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </ScrollArea>

      <DentistPrint d={d} isStaff={isStaff} canSeeEmail={canSeeEmail} showCallback={showCallback} showDocuments={isStaff || access.isLab} />
      {showDates && (
        <DateDialog
          open={dialog === 'date'}
          onOpenChange={(o) => setDialog(o ? 'date' : null)}
          contactId={d.id}
          name={praxis}
          kind="dentist"
          purpose={`Termin in der Stufe „${dentistPhaseLabel(d.phase)}“`}
        />
      )}
      <EditSheet key={`${d.id}-${dialog === 'edit'}`} d={d} open={dialog === 'edit'} onOpenChange={(o) => setDialog(o ? 'edit' : null)} canSeeEmail={canSeeEmail} />
      <ConfirmDialog
        open={dialog === 'noInterest'}
        onOpenChange={(o) => setDialog(o ? 'noInterest' : null)}
        title="Kein Interesse?"
        confirmLabel="Auf „Kein Interesse“ setzen"
        pending={changePhase.isPending}
        onConfirm={() => changePhase.mutate(DENTIST_NO_INTEREST, { onSuccess: () => (notify.success('Stufe geändert', 'Kein Interesse'), setDialog(null)), onError: fail })}
      >
        <p>
          <b>{praxis}</b> wird auf „Kein Interesse“ gesetzt. Termine und Aufgaben bleiben erhalten, die Praxis bekommt keine Nachricht.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'approve'}
        onOpenChange={(o) => setDialog(o ? 'approve' : null)}
        title="Zahnarzt bestätigen?"
        confirmLabel="Zahnarzt bestätigen"
        pending={update.isPending}
        onConfirm={() =>
          update.mutate({ confirmed: 1, confirmed_by: me!.id }, { onSuccess: () => (notify.success('Zahnarzt bestätigt'), setDialog(null)), onError: fail })
        }
      >
        <p>Die E-Mail-Adresse wird danach auch für das Labor sichtbar.</p>
      </ConfirmDialog>
      {canDelete && (
        <ConfirmDialog
          open={dialog === 'delete'}
          onOpenChange={(o) => setDialog(o ? 'delete' : null)}
          title={`${praxis} löschen?`}
          confirmLabel="Zahnarzt löschen"
          destructive
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(d.id, {
              onSuccess: () => (notify.success('Zahnarzt gelöscht', praxis), setDialog(null), onClose()),
              onError: () => notify.error('Zahnarzt nicht gelöscht', 'Bitte erneut versuchen.'),
            })
          }
        >
          <p>Der Zahnarzt verschwindet aus der Liste, seine Termine werden mit gelöscht.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

function Website({ url }: { url: string }) {
  const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  let ok = true;
  try {
    new URL(href);
  } catch {
    ok = false;
  }
  return ok ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-muted-foreground hover:text-primary-dark hover:underline">
      {url.replace(/^https?:\/\//i, '').replace(/\/$/, '')} <ExternalLink className="size-3.5" aria-hidden />
    </a>
  ) : (
    <p className="mt-0.5 text-muted-foreground">{url}</p>
  );
}

function PracticeFacts({ d }: { d: Detail }) {
  const birthday = realBirthday(d.dentistmeta.birthday);
  const rows: [string, string][] = [];
  if (birthday) rows.push(['Geburtstag', formatDate(parseDate(birthday)!)]);
  if (d.dentistmeta.insurance) rows.push(['Bemerkung', d.dentistmeta.insurance]);
  if (!rows.length) return null;
  return (
    <Section title="Praxis">
      <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="min-w-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

const MAX_MB = 10;
const ACCEPT = ['image/jpeg', 'image/png', 'application/pdf'];

/** Dokumente der Praxis. Hochladen über die Token-Route des Bestands (Feld `attachment`). */
function Documents({ d }: { d: Detail }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const files = [...d.attachments].sort((a, b) => b.id - a.id);

  async function onFiles(list: FileList | null) {
    const file = list?.[0];
    if (!file) return;
    if (!ACCEPT.includes(file.type)) return notify.error('Datei nicht hochgeladen', 'Erlaubt sind JPEG, PNG und PDF.');
    if (file.size > MAX_MB * 1024 * 1024) return notify.error('Datei nicht hochgeladen', `Höchstens ${MAX_MB} MB.`);
    const form = new FormData();
    form.append('attachment', file);
    setBusy(true);
    try {
      await upload(`/attachments/uploaddentist/${d.token}`, form);
      notify.success('Dokument hochgeladen', file.name);
      await qc.invalidateQueries({ queryKey: ['dentist', d.id] });
    } catch {
      notify.error('Dokument nicht hochgeladen', 'Bitte erneut versuchen.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <Section
      title="Dokumente"
      action={
        <Button variant="ghost" size="sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Upload />} Hochladen
        </Button>
      }
    >
      <input ref={input} type="file" accept=".jpg,.jpeg,.png,.pdf" className="sr-only" tabIndex={-1} aria-label="Dokument hochladen" onChange={(e) => onFiles(e.target.files)} />
      {files.length === 0 ? (
        <p className="text-muted-foreground">Noch keine Dokumente.</p>
      ) : (
        <ul className="grid gap-1">
          {files.map((f) => {
            const name = f.path.split('/').pop() ?? `Dokument ${f.id}`;
            const pdf = name.toLowerCase().endsWith('.pdf');
            return (
              <li key={f.id}>
                <a href={`/attachments/${f.id}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 rounded-md py-1 hover:text-primary-dark hover:underline">
                  {pdf ? <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                  <span className="truncate">{name}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function Questions({ d }: { d: Detail }) {
  const update = useUpdateDentist(d);
  const m = d.dentistmeta;
  const [note, setNote] = useState(m.insurance ?? '');
  useEffect(() => setNote(m.insurance ?? ''), [m.insurance]);
  const save = (patch: Partial<DentistMetaFull>) =>
    update.mutate({ dentistmeta: patch }, { onError: () => notify.error('Antwort nicht gespeichert', 'Bitte erneut versuchen.') });

  return (
    <div className="grid gap-1">
      {QUESTIONS.map((q) => (
        <div key={q.key} className="flex min-h-11 items-center justify-between gap-4 border-b border-[var(--plate-edge)] py-1.5 last-of-type:border-0">
          <span id={`dq-${q.key}`}>{q.label}</span>
          <Segmented aria-labelledby={`dq-${q.key}`} options={[...OPTIONS]} value={(m[q.key] as YesNo) ?? null} onChange={(v) => save({ [q.key]: v })} />
        </div>
      ))}
      <div className="mt-3">
        <Label htmlFor="dentist-note">Bemerkung</Label>
        <Textarea
          id="dentist-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== (m.insurance ?? '') && save({ insurance: note })}
        />
        <p className="mt-1.5 text-[13px] text-muted-foreground">Speichert beim Verlassen des Feldes.</p>
      </div>
    </div>
  );
}

function EditSheet({ d, open, onOpenChange, canSeeEmail }: { d: Detail; open: boolean; onOpenChange: (o: boolean) => void; canSeeEmail: boolean }) {
  const m = d.dentistmeta;
  const update = useUpdateDentist(d);
  const [f, setF] = useState({
    praxisname: m.praxisname ?? '',
    name: m.name ?? '',
    email: m.email ?? '',
    tel: m.tel ?? '',
    mobile: m.mobile ?? '',
    street: m.street ?? '',
    zip: m.zip ?? '',
    city: m.city ?? '',
    website: m.website ?? '',
    birthday: realBirthday(m.birthday),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const missing = !f.praxisname.trim() && !f.name.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (missing) return;
    try {
      await update.mutateAsync({ dentistmeta: { ...f, praxisname: f.praxisname.trim(), name: f.name.trim() } });
      notify.success('Praxisdaten gespeichert');
      onOpenChange(false);
    } catch {
      notify.error('Praxisdaten nicht gespeichert', 'Bitte Angaben prüfen und erneut versuchen.');
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title="Praxisdaten bearbeiten"
        description={m.praxisname ?? m.name ?? undefined}
        footer={
          <>
            <SheetClose asChild>
              <Button variant="outline">Abbrechen</Button>
            </SheetClose>
            <Button type="submit" form="edit-dentist" disabled={update.isPending || missing}>
              {update.isPending && <Loader2 className="animate-spin" />}
              Speichern
            </Button>
          </>
        }
      >
        <form id="edit-dentist" onSubmit={submit} className="grid gap-4">
          <FormField label="Praxis" error={missing ? 'Bitte Praxis oder Namen eingeben.' : null}>
            <Input value={f.praxisname} onChange={set('praxisname')} autoComplete="off" />
          </FormField>
          <FormField label="Zahnarzt oder Zahnärztin">
            <Input value={f.name} onChange={set('name')} autoComplete="off" />
          </FormField>
          {canSeeEmail && (
            <FormField label="E-Mail">
              <Input type="email" value={f.email} onChange={set('email')} autoComplete="off" />
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Telefon">
              <Input className="num" value={f.tel} onChange={set('tel')} inputMode="tel" autoComplete="off" />
            </FormField>
            <FormField label="Mobil">
              <Input className="num" value={f.mobile} onChange={set('mobile')} inputMode="tel" autoComplete="off" />
            </FormField>
          </div>
          <FormField label="Straße">
            <Input value={f.street} onChange={set('street')} autoComplete="off" />
          </FormField>
          <div className="grid grid-cols-[128px_1fr] gap-3">
            <FormField label="PLZ">
              <Input className="num" value={f.zip} onChange={set('zip')} inputMode="numeric" autoComplete="off" />
            </FormField>
            <FormField label="Ort">
              <Input value={f.city} onChange={set('city')} autoComplete="off" />
            </FormField>
          </div>
          <FormField label="Website">
            <Input value={f.website} onChange={set('website')} placeholder="www.praxis-beispiel.de" autoComplete="off" />
          </FormField>
          <FormField label="Geburtstag">
            <DateField value={f.birthday} onChange={(v) => setF((x) => ({ ...x, birthday: v }))} compact years={[1930, new Date().getFullYear() - 18]} className="w-[220px]" placeholder="Nicht angegeben" />
          </FormField>
          <p className="text-[13px] text-muted-foreground">Ein leeres Telefonfeld lässt die gespeicherte Nummer unverändert.</p>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function DetailSkeleton() {
  return (
    <div aria-label="Lädt" className="grid gap-3">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="mt-6 h-9 w-1/2" />
      <Skeleton className="mt-6 h-6 w-full" />
      <Skeleton className="mt-6 h-9 w-full" />
    </div>
  );
}
