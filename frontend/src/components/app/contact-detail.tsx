import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive, ArchiveRestore, BadgeCheck, CalendarPlus, CheckCircle2, Copy, ExternalLink, Lock, MoreHorizontal, NotebookPen,
  Pencil, Phone, Send, Trash2, Undo2, X,
} from 'lucide-react';
import {
  releaseContactLock, useAccess, useChangePhase, useContact, useContactLock, useCurrentUser, useUpdateContact,
} from '@/api/hooks';
import type { ContactDetail as Detail } from '@/api/types';
import { DsgvoNote } from '@/components/edc/dsgvo-note';
import { PhaseProgress } from '@/components/edc/phase-progress';
import { Badge } from '@/components/ui/badge';
import { Button, Kbd } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { notify } from '@/components/ui/toaster';
import { useHotkeys } from '@/lib/hotkeys';
import { formatDate, formatTime, parseDate } from '@/lib/format';
import type { PhaseId } from '@/lib/phases';
import { CallbackSection } from './contact/callback';
import { DatesSection } from './contact/dates';
import { DeleteContactDialog } from './contact/delete-dialog';
import { EditSheet } from './contact/edit-sheet';
import { NotesSection, TimelineSection } from './contact/history';
import { InternalSection, LabSection, PreferredTime } from './contact/info';
import { MovebackDialog } from './contact/moveback-dialog';
import { Questions } from './contact/questions';
import { ReferDialog } from './contact/refer-dialog';
import { TasksSection } from './contact/tasks';
import { DateDialog } from './date-dialog';
import { NoInterestDialog } from './no-interest-dialog';

export function ContactDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: c, isLoading, isError } = useContact(id);

  return (
    <aside aria-label="Kontakt" className="flex h-full w-[540px] shrink-0 flex-col overflow-y-auto p-6 pl-0">
      <Card className="relative flex-1 p-7">
        {isLoading && <DetailSkeleton />}
        {isError && <p className="text-destructive">Kontakt konnte nicht geladen werden.</p>}
        {!isLoading && !isError && !c && (
          <p className="pr-10 text-muted-foreground">Dieser Kontakt ist gelöscht oder für Ihr Konto nicht sichtbar.</p>
        )}
        {c && <DetailBody key={c.id} c={c} onClose={onClose} />}
        {!c && (
          <Button variant="ghost" size="icon-sm" className="absolute right-4 top-4" onClick={onClose} aria-label="Detail schließen">
            <X />
          </Button>
        )}
      </Card>
    </aside>
  );
}

type DialogName = 'date' | 'noInterest' | 'edit' | 'refer' | 'moveback' | 'delete' | 'approve' | null;

function DetailBody({ c, onClose }: { c: Detail; onClose: () => void }) {
  const access = useAccess()!;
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
  const update = useUpdateContact(c);
  const [dialog, setDialog] = useState<DialogName>(null);
  const [tab, setTab] = useState('overview');
  const callRef = useRef<HTMLAnchorElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);

  // Bearbeitungssperre wie im Bestand: zeigt, wer den Kontakt gerade offen hat
  const lock = useContactLock(c.id, me!.id);
  const lockedBy = lock.data && lock.data.user_id !== me!.id ? lock.data : null;
  const [override, setOverride] = useState(false);
  const mine = lock.data?.user_id === me!.id;
  useEffect(() => () => void (mine && releaseContactLock(c.id)), [mine, c.id]);

  const focusNote = () => {
    setTab('history');
    setTimeout(() => noteRef.current?.focus(), 30);
  };
  const keys = useMemo(
    () => ({ a: () => callRef.current?.click(), t: () => setDialog('date'), n: focusNote, e: () => setDialog('edit') }),
    [],
  );
  useHotkeys(keys, dialog === null && (!lockedBy || override));

  function selectPhase(p: PhaseId) {
    if (p !== c.phase) changePhase.mutate(p, { onError: () => notify.error('Phase nicht gespeichert', 'Bitte erneut versuchen.') });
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

  return (
    <>
      <div className="absolute right-4 top-4 flex gap-1">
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
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href={`/app/kontakt/${c.id}`}>
                <ExternalLink /> Im bisherigen CRM öffnen
              </a>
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

      <header className="pr-20">
        <h2 className="text-[28px] font-[650] leading-[34px] tracking-[-0.02em]">
          {m?.salutation && <span className="sr-only">{m.salutation} </span>}
          {name}
        </h2>
        <p className="mt-1 text-muted-foreground">{meta}</p>
        <PreferredTime c={c} />
        {(!c.confirmed || c.archived || (isStaff && c.queued) || (isStaff && !!c.movedback)) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {!c.confirmed && (
              <button type="button" onClick={() => setDialog('approve')} className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                <Badge variant="due">Noch nicht bestätigt · bestätigen</Badge>
              </button>
            )}
            {!!c.archived && <Badge variant="neutral">Archiviert</Badge>}
            {isStaff && !!c.queued && <Badge variant="outline">In der Padento-Schleife</Badge>}
            {isStaff && !!c.movedback && <Badge variant="outline">{c.movedback}× zurückgeleitet</Badge>}
          </div>
        )}
      </header>

      {lockedBy && !override ? (
        <div role="alert" className="mt-6 rounded-md bg-highlight-subtle px-4 py-3.5 text-highlight-ink">
          <p className="flex items-center gap-2 font-medium">
            <Lock className="size-4" /> {lockedBy.user?.name ?? 'Jemand anderes'} arbeitet gerade an diesem Kontakt
          </p>
          <p className="mt-1 text-[13px] leading-[18px]">
            Geöffnet um {formatTime(parseDate(lockedBy.created_at)!)} Uhr, zuletzt aktiv {formatTime(parseDate(lockedBy.updated_at)!)} Uhr.
            Damit niemand doppelt anruft, bitte kurz abstimmen.
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setOverride(true)}>
            Trotzdem bearbeiten
          </Button>
        </div>
      ) : (
        <>
          <section aria-label="Erreichbarkeit" className="mt-6">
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
                <CalendarPlus /> Termin eintragen <Kbd>T</Kbd>
              </Button>
              <Button variant="outline" title="Notiz schreiben (N)" onClick={focusNote}>
                <NotebookPen /> Notiz
              </Button>
            </div>
          </section>

          <section aria-label="Phase" className="mt-7">
            <PhaseProgress phase={c.phase} onSelect={selectPhase} disabled={changePhase.isPending} />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[13px] text-muted-foreground" role="status">
                {changePhase.isPending ? 'Wird gespeichert …' : 'Stufe anklicken, um die Phase zu ändern.'}
              </span>
              {c.phase !== 6 && (
                <Button variant="ghost" size="sm" onClick={() => setDialog('noInterest')}>
                  Kein Interesse
                </Button>
              )}
            </div>
          </section>

          <Tabs value={tab} onValueChange={setTab} className="mt-6">
            <TabsList className="w-full">
              <TabsTrigger value="overview" className="flex-1">Überblick</TabsTrigger>
              <TabsTrigger value="questions" className="flex-1">Fragen</TabsTrigger>
              <TabsTrigger value="history" className="flex-1">
                Verlauf{c.notes.length ? <span className="num text-muted-foreground">{c.notes.length}</span> : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-5 grid gap-5">
              <DatesSection c={c} onAdd={() => setDialog('date')} />
              {isStaff && <CallbackSection c={c} />}
              <TasksSection c={c} canDelete={access.isAdmin || access.isLab} />
              {(isStaff || c.lab) && <LabSection c={c} onRefer={isStaff ? () => setDialog('refer') : undefined} />}
              {isStaff && <InternalSection c={c} />}
              <DsgvoNote acceptedAt={c.accepted_dsgvo_at} deletionAt={c.estimated_deletation_at} requestedDeletionAt={c.requested_deletation_at} />
            </TabsContent>

            <TabsContent value="questions" className="mt-5">
              <Questions c={c} />
            </TabsContent>

            <TabsContent value="history" className="mt-5 grid gap-5">
              <NotesSection c={c} noteRef={noteRef} canDelete={access.isAdmin} />
              <TimelineSection id={c.id} />
            </TabsContent>
          </Tabs>
        </>
      )}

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
      </ConfirmDialog>
    </>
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
