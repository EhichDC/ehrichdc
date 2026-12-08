import { useEffect, useMemo, useRef, useState } from 'react';
import { RING, phaseLabel } from '@/lib/phases';
import {
  Archive, ArchiveRestore, BadgeCheck, CalendarPlus, CheckCircle2, Copy, Lock, Maximize2, Minimize2, MoreHorizontal, NotebookPen,
  Pencil, Phone, Printer, Send, ShieldCheck, Trash2, Undo2, X,
} from 'lucide-react';
import {
  releaseContactLock, useAccess, useChangePhase, useContact, useContactLock, useCurrentUser, useUpdateContact,
} from '@/api/hooks';
import type { ContactDetail as Detail } from '@/api/types';
import { DsgvoNote } from '@/components/edc/dsgvo-note';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { RecordNav, type RecordNavProps } from '@/components/edc/record-nav';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, Kbd } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { detailColumns, useDetailExpand } from './record-workspace';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/components/ui/toaster';
import { useHotkeys } from '@/lib/hotkeys';
import { formatDate, formatTime, parseDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { CallbackSection } from './contact/callback';
import { DatesSection } from './contact/dates';
import { DeleteContactDialog } from './contact/delete-dialog';
import { EditSheet } from './contact/edit-sheet';
import { NotesSection, TimelineSection } from './contact/history';
import { InternalSection, LabSection, PreferredTime } from './contact/info';
import { ContactPrint } from './contact/print';
import { MovebackDialog } from './contact/moveback-dialog';
import { Questions } from './contact/questions';
import { ReferDialog } from './contact/refer-dialog';
import { TasksSection } from './contact/tasks';
import { DateDialog } from './date-dialog';
import { NoInterestDialog } from './no-interest-dialog';

export interface ContactDetailProps {
  id: number;
  onClose: () => void;
  /** Position in der Liste mit Vor/Zurück; ohne Liste (z. B. Termine) weglassen. */
  nav?: RecordNavProps;
  /** Breite; Standard 540px. In der Kontaktliste bestimmt der ziehbare Bereich die Breite. */
  className?: string;
}

export function ContactDetail({ id, onClose, nav, className }: ContactDetailProps) {
  const { data: c, isLoading, isError } = useContact(id);

  return (
    <aside aria-label="Kontakt" className={cn('@container flex h-full min-w-0 shrink-0 flex-col', className ?? 'w-[540px]')}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {isLoading && (
          <div className="p-6">
            <DetailSkeleton />
          </div>
        )}
        {isError && <p className="p-6 text-destructive">Kontakt konnte nicht geladen werden.</p>}
        {!isLoading && !isError && !c && (
          <p className="p-6 pr-16 text-muted-foreground">Dieser Kontakt ist gelöscht oder für Ihr Konto nicht sichtbar.</p>
        )}
        {c && <DetailBody key={c.id} c={c} onClose={onClose} nav={nav} />}
        {!c && (
          <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" onClick={onClose} aria-label="Detail schließen">
            <X />
          </Button>
        )}
      </div>
    </aside>
  );
}

type DialogName = 'date' | 'noInterest' | 'edit' | 'refer' | 'moveback' | 'delete' | 'approve' | null;

function DetailBody({ c, onClose, nav }: { c: Detail; onClose: () => void; nav?: RecordNavProps }) {
  const access = useAccess()!;
  const expand = useDetailExpand();
  const cols = detailColumns(!!expand?.expanded);
  const { data: me } = useCurrentUser();
  const m = c.patientmeta;
  const name = m?.name?.trim() || 'Ohne Namen';
  const phone = m?.tel || m?.mobile || '';
  const created = parseDate(c.created_at);

  const isStaff = access.isAdmin || access.roles.has('user');
  const canSeeEmail = !!c.confirmed || isStaff;
  const canMoveback =
    (isStaff || access.isLab) && !c.queued && (c.movedback ?? 0) < 2 && [1, 4].includes(c.lab?.membership ?? -1);

  const changePhase = useChangePhase(c.id);
  const [celebrate, setCelebrate] = useState(0);
  const update = useUpdateContact(c);
  const [dialog, setDialog] = useState<DialogName>(null);
  const [tab, setTab] = useState('overview');
  const callRef = useRef<HTMLAnchorElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [feed, setFeed] = useState<'all' | 'notes' | 'system'>('all');
  const [details, setDetails] = useState<string[]>([]);
  const detailsRef = useRef<HTMLDivElement>(null);
  const showPrivacy = () => {
    setTab('overview');
    setDetails((d) => (d.includes('privacy') ? d : [...d, 'privacy']));
    setTimeout(() => detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 220);
  };

  // Bearbeitungssperre wie im Bestand: zeigt, wer den Kontakt gerade offen hat
  const lock = useContactLock(c.id, me!.id);
  const lockedBy = lock.data && lock.data.user_id !== me!.id ? lock.data : null;
  const [override, setOverride] = useState(false);
  const mine = lock.data?.user_id === me!.id;
  useEffect(() => () => void (mine && releaseContactLock(c.id)), [mine, c.id]);

  const focusNote = () => {
    setTab('history');
    setFeed((f) => (f === 'system' ? 'all' : f));
    setTimeout(() => noteRef.current?.focus(), 30);
  };
  const keys = useMemo(
    () => ({ a: () => callRef.current?.click(), t: () => setDialog('date'), n: focusNote, e: () => setDialog('edit') }),
    [],
  );
  useHotkeys(keys, dialog === null && (!lockedBy || override));

  function selectPhase(p: number) {
    if (p === c.phase) return;
    changePhase.mutate(p, {
      // „Auftrag erhalten“ ist das Ziel des Rings: kleiner Erfolgsmoment
      onSuccess: () => {
        if (p !== RING[RING.length - 1]!.id) return;
        setCelebrate((n) => n + 1);
        notify.celebrate(`${name}: ${phaseLabel(p)}`, 'Der Kontakt hat die letzte Phase erreicht.');
      },
      onError: () => notify.error('Phase nicht gespeichert', 'Bitte erneut versuchen.'),
    });
  }

  function toggleArchive() {
    const to = c.archived ? 0 : 1;
    update.mutate(
      { archived: to },
      {
        onSuccess: () => notify.success(to ? 'Kontakt archiviert' : 'Kontakt aus dem Archiv geholt'),
        onError: () => notify.error('Nicht gespeichert', 'Bitte erneut versuchen.'),
      },
    );
  }

  const meta = [m?.zip || m?.city ? [m?.zip, m?.city].filter(Boolean).join(' ') : null, created && `Anfrage vom ${formatDate(created)}`, c.lab?.name ?? 'ohne Labor']
    .filter(Boolean)
    .join(' · ');

  const privacy = c.requested_deletation_at
    ? { label: 'Löschung beantragt', cls: 'text-destructive' }
    : c.accepted_dsgvo_at
      ? { label: 'Einwilligung liegt vor', cls: 'text-primary-dark' }
      : { label: 'Keine Einwilligung', cls: 'text-highlight-ink' };
  const locked = !!lockedBy && !override;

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
        <Tooltip content={<>Kontaktdaten bearbeiten <Kbd className="ml-1">E</Kbd></>} side="bottom">
          <Button variant="ghost" size="icon-sm" aria-label="Kontaktdaten bearbeiten" onClick={() => setDialog('edit')}>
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
              <Pencil /> Kontaktdaten bearbeiten <Kbd className="ml-auto">E</Kbd>
            </DropdownMenuItem>
            {!c.confirmed && (
              <DropdownMenuItem onSelect={() => setDialog('approve')}>
                <BadgeCheck /> Kontakt bestätigen …
              </DropdownMenuItem>
            )}
            {isStaff && (
              <DropdownMenuItem onSelect={() => setDialog('refer')}>
                <Send /> An Labor weiterleiten …
              </DropdownMenuItem>
            )}
            {canMoveback && (
              <DropdownMenuItem onSelect={() => setDialog('moveback')}>
                <Undo2 /> An Padento zurückgeben …
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={toggleArchive}>
              {c.archived ? <ArchiveRestore /> : <Archive />}
              {c.archived ? 'Aus dem Archiv holen' : 'Archivieren'}
            </DropdownMenuItem>
            {/* nach dem Schließen des Menüs, sonst landet der Fokus-Rücksprung im Druckdialog */}
            <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 50)}>
              <Printer /> Drucken
            </DropdownMenuItem>
            {access.isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => setDialog('delete')}>
                  <Trash2 /> Kontakt löschen …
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

        <h2 className="font-display text-[22px] font-semibold leading-7 tracking-[-0.01em]">
          {m?.salutation && <span className="sr-only">{m.salutation} </span>}
          {name}
        </h2>
        <p className="mt-1 text-muted-foreground">{meta}</p>
        <PreferredTime c={c} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {!c.confirmed && (
            <button type="button" onClick={() => setDialog('approve')} className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
              <Badge variant="due">Noch nicht bestätigt · bestätigen</Badge>
            </button>
          )}
          <button type="button" onClick={showPrivacy} className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <Badge variant="outline" className={privacy.cls}>
              <ShieldCheck className="size-3.5" /> {privacy.label}
            </Badge>
          </button>
          {!!c.archived && <Badge variant="neutral">Archiviert</Badge>}
          {isStaff && !!c.queued && <Badge variant="outline">In der Padento-Schleife</Badge>}
          {isStaff && !!c.movedback && <Badge variant="outline">{c.movedback}× zurückgeleitet</Badge>}
        </div>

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
              {m?.tel && m?.mobile && <p className="num mt-0.5 text-muted-foreground">Mobil {m.mobile}</p>}
              {m?.email && canSeeEmail && (
                <a href={`mailto:${m.email}`} className="mt-0.5 block truncate text-muted-foreground hover:text-primary-dark hover:underline">
                  {m.email}
                </a>
              )}
              {m?.email && !canSeeEmail && <p className="mt-0.5 text-muted-foreground">E-Mail sichtbar nach Bestätigung</p>}
              {m?.street && <p className="mt-0.5 text-muted-foreground">{m.street}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild>
                  <a ref={callRef} href={phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined} aria-disabled={!phone}>
                    <Phone /> Anrufen <Kbd>A</Kbd>
                  </a>
                </Button>
                <Button variant="outline" onClick={() => setDialog('date')}>
                  <CalendarPlus /> Termin <Kbd>T</Kbd>
                </Button>
                <Button variant="outline" title="Notiz schreiben (N)" onClick={focusNote}>
                  <NotebookPen /> Notiz
                </Button>
              </div>
            </section>

            <section aria-label="Phase" className="mt-6">
              <PhaseProgress
                phase={c.phase}
                onSelect={selectPhase}
                celebrate={celebrate}
                disabled={changePhase.isPending}
                aside={
                  changePhase.isPending ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
                      <Spinner /> Speichert
                    </span>
                  ) : (
                    c.phase !== 6 && (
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
              <AlertTitle>{lockedBy!.user?.name ?? 'Jemand anderes'} arbeitet gerade an diesem Kontakt</AlertTitle>
              <AlertDescription>
                Geöffnet um {formatTime(parseDate(lockedBy!.created_at)!)} Uhr, zuletzt aktiv {formatTime(parseDate(lockedBy!.updated_at)!)} Uhr.
                Damit niemand doppelt anruft, bitte kurz abstimmen.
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
                Verlauf{c.notes.length ? <span className="num text-muted-foreground">{c.notes.length}</span> : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" forceMount={cols.forceMount} className={cn('mt-4 grid gap-3', cols.grid)}>
              <DatesSection c={c} onAdd={() => setDialog('date')} />
              {isStaff && <CallbackSection c={c} />}
              <TasksSection c={c} canDelete={access.isAdmin || access.isLab} />
              <Accordion ref={detailsRef} type="multiple" value={details} onValueChange={setDetails} className="border-b border-[var(--plate-edge)]">
                {(isStaff || c.lab) && (
                  <AccordionItem value="lab">
                    <AccordionTrigger>
                      <Summary title="Labor" hint={c.lab?.name ?? 'ohne Labor'} />
                    </AccordionTrigger>
                    <AccordionContent>
                      <LabSection c={c} bare onRefer={isStaff ? () => setDialog('refer') : undefined} />
                    </AccordionContent>
                  </AccordionItem>
                )}
                {isStaff && (
                  <AccordionItem value="intern">
                    <AccordionTrigger>
                      <Summary title="Intern" hint={c.queued ? 'in der Padento-Schleife' : undefined} />
                    </AccordionTrigger>
                    <AccordionContent>
                      <InternalSection c={c} bare />
                    </AccordionContent>
                  </AccordionItem>
                )}
                <AccordionItem value="privacy">
                  <AccordionTrigger>
                    <Summary title="Datenschutz" hint={privacy.label} />
                  </AccordionTrigger>
                  <AccordionContent>
                    <DsgvoNote acceptedAt={c.accepted_dsgvo_at} deletionAt={c.estimated_deletation_at} requestedDeletionAt={c.requested_deletation_at} />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>

            <TabsContent value="questions" forceMount={cols.forceMount} className={cn('mt-5', cols.block)}>
              <h3 className={cols.heading}>Fragen</h3>
              <Questions c={c} />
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
              {feed !== 'system' && <NotesSection c={c} noteRef={noteRef} canDelete={access.isAdmin} />}
              {feed !== 'notes' && <TimelineSection id={c.id} />}
            </TabsContent>
          </Tabs>
          )}
        </div>
      </ScrollArea>

      <ContactPrint c={c} isStaff={isStaff} canSeeEmail={canSeeEmail} />
      <DateDialog open={dialog === 'date'} onOpenChange={(o) => setDialog(o ? 'date' : null)} contactId={c.id} name={name} />
      <NoInterestDialog
        open={dialog === 'noInterest'}
        onOpenChange={(o) => setDialog(o ? 'noInterest' : null)}
        name={name}
        confirmed={!!c.confirmed}
        queued={!!c.queued}
        pending={changePhase.isPending}
        onConfirm={() => changePhase.mutate(6, { onSuccess: () => setDialog(null) })}
      />
      <EditSheet
        key={`${c.id}-${dialog === 'edit'}`}
        c={c}
        open={dialog === 'edit'}
        onOpenChange={(o) => setDialog(o ? 'edit' : null)}
        canSeeEmail={canSeeEmail}
        canEditEmail={!access.isLab}
      />
      {isStaff && <ReferDialog c={c} open={dialog === 'refer'} onOpenChange={(o) => setDialog(o ? 'refer' : null)} />}
      {canMoveback && <MovebackDialog c={c} open={dialog === 'moveback'} onOpenChange={(o) => setDialog(o ? 'moveback' : null)} />}
      {access.isAdmin && (
        <DeleteContactDialog
          id={c.id}
          name={name}
          requestedDeletion={!!c.requested_deletation_at}
          open={dialog === 'delete'}
          onOpenChange={(o) => setDialog(o ? 'delete' : null)}
          onDeleted={onClose}
        />
      )}
      <ConfirmDialog
        open={dialog === 'approve'}
        onOpenChange={(o) => setDialog(o ? 'approve' : null)}
        title="Kontakt bestätigen?"
        confirmLabel="Kontakt bestätigen"
        pending={update.isPending}
        onConfirm={() =>
          update.mutate(
            { confirmed: 1, confirmed_by: me!.id },
            {
              onSuccess: () => (notify.success('Kontakt bestätigt'), setDialog(null)),
              onError: () => notify.error('Kontakt nicht bestätigt', 'Bitte erneut versuchen.'),
            },
          )
        }
      >
        <p>Die E-Mail-Adresse wird danach auch für das Labor sichtbar.</p>
        <p>Bestätigen Sie nur, wenn {name} eingewilligt hat.</p>
        {/* PatientWasApproved hebt Stufe 1 auf 2, außer in der Padento-Schleife; Mails sind dort auskommentiert */}
        {!c.queued && c.phase < 2 && <p>Der Kontakt rückt dabei auf die Stufe „Kontaktaufnahme“.</p>}
      </ConfirmDialog>
    </>
  );
}

function Summary({ title, hint }: { title: string; hint?: string }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      {title}
      {hint && <span className="truncate text-[13px] font-normal text-muted-foreground">{hint}</span>}
    </span>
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
