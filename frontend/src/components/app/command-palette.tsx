import * as React from 'react';
import { useNavigate } from 'react-router';
import { Command } from 'cmdk';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { ArrowUpRight, CornerDownLeft, FlaskConical, LogOut, Plus, Search, Stethoscope, UserRound } from 'lucide-react';
import { useContacts } from '@/api/contacts';
import { useDentists } from '@/api/dentists';
import { useLabs } from '@/api/labs';
import { useDebounced } from '@/lib/use-debounced';
import { phaseLabel, dentistPhaseLabel } from '@/lib/phases';
import type { Access, NavItem } from '@/lib/access';
import { cn } from '@/lib/utils';
import { Kbd } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { PhaseMeter } from '@/components/edc/phase-meter';
import { NAV_ICON } from './app-sidebar';

const PER_GROUP = 6;
const SORT = { name: 'patients.created_at', dir: 'desc' } as const;

const itemCls =
  'group/cmd flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-md px-3 py-1.5 text-sm outline-none data-[selected=true]:bg-primary/10 [&>svg:first-child]:size-[18px] [&>svg:first-child]:shrink-0 [&>svg:first-child]:text-muted-foreground data-[selected=true]:[&>svg:first-child]:text-primary-dark';
const groupCls =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground';

const place = (...xs: (string | null | undefined)[]) => xs.filter(Boolean).join(' ');
const norm = (s: string) => s.toLocaleLowerCase('de').normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Öffnet sich mit ⌘K bzw. Strg+K von überall. */
export function useCommandPaletteHotkey(setOpen: React.Dispatch<React.SetStateAction<boolean>>) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
}

/**
 * Globale Suche und Befehle: Kontakte (auch per Telefonnummer), Zahnärzte und Labore je nach Rolle,
 * dazu Seiten und Aktionen. Datensätze sucht der Server, Seiten und Aktionen filtert die Palette selbst.
 */
export function CommandPalette({
  open,
  onOpenChange,
  nav,
  access,
  onLogout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nav: NavItem[];
  access: Access;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = React.useState('');
  const q = useDebounced(query.trim(), 220);
  const searching = q.length >= 2;

  const has = (id: string) => nav.some((i) => i.id === id && i.to);
  const canCreate = has('contacts') && (!access.isLab || access.isCrmUser);

  const on = { contacts: open && searching && has('contacts'), dentists: open && searching && has('dentists'), labs: open && searching && has('labs') };
  const contacts = useContacts(
    { search: q, phase: null, status: 'reset', lab: 'reset', queued: 'reset', documents: 'reset', page: 1, perPage: PER_GROUP, sort: { ...SORT } },
    on.contacts,
  );
  const dentists = useDentists(
    { search: q, status: 'reset', lab: 'reset', phase: null, page: 1, perPage: PER_GROUP, sort: { name: 'dentist_contacts.created_at', dir: 'desc' } },
    on.dentists,
  );
  const labs = useLabs(
    { search: q, status: 'reset', membership: 'reset', crm: false, dentistCrm: false, page: 1, perPage: PER_GROUP, sort: { name: 'name', dir: 'asc' } },
    on.labs,
  );

  React.useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const go = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  const openItem = (i: NavItem) =>
    go(() => {
      if (i.to) navigate(i.to);
      else if (i.href && i.newTab) window.open(i.href, '_blank', 'noopener');
      else if (i.href) window.location.assign(i.href);
    });

  const needle = norm(query.trim());
  const match = (label: string) => !needle || norm(label).includes(needle);
  const pages = nav.filter((i) => match(i.label));
  const actions = [
    canCreate && { id: 'new', label: 'Neuer Kontakt', icon: Plus, run: () => navigate('/kontakte?neu=1') },
    { id: 'logout', label: 'Abmelden', icon: LogOut, run: onLogout },
  ].filter((a): a is { id: string; label: string; icon: typeof Plus; run: () => void } => !!a && match(a.label));

  // Platzhalter aus dem Cache (keepPreviousData) nur zeigen, solange die Gruppe überhaupt sucht
  const contactRows = on.contacts ? (contacts.data?.data.data ?? []) : [];
  const dentistRows = on.dentists ? (dentists.data?.data.data ?? []) : [];
  const labRows = on.labs ? (labs.data?.data.data ?? []) : [];
  const loading = [contacts, dentists, labs].some((r) => r.isFetching);
  const stale = query.trim() !== q;
  const staff = access.isAdmin || access.roles.has('user');

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)] backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            'glass shadow-float fixed left-1/2 top-[12vh] z-50 w-[min(640px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-lg outline-none',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] data-[state=open]:slide-in-from-top-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98]',
          )}
        >
          <DialogPrimitive.Title className="sr-only">Suchen und springen</DialogPrimitive.Title>
          <Command shouldFilter={false} loop label="Suchen und springen" className="flex max-h-[min(560px,76vh)] flex-col">
            <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border/70 px-4">
              <Search className="size-[18px] shrink-0 text-muted-foreground" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder={has('contacts') ? 'Kontakt, Telefonnummer oder Seite suchen' : has('dentists') ? 'Zahnarzt, Praxis oder Seite suchen' : 'Seite suchen'}
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
              />
              {(loading || (searching && stale)) && <Spinner className="size-4 text-muted-foreground" />}
              <Kbd>esc</Kbd>
            </div>

            <Command.List className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-2">
              <Command.Empty className="px-3 py-10 text-center text-muted-foreground">
                {loading || stale ? 'Sucht …' : `Nichts gefunden für „${query.trim()}“.`}
              </Command.Empty>

              {contactRows.length > 0 && (
                <Command.Group heading="Kontakte" className={groupCls}>
                  {contactRows.map((c) => {
                    const m = c.patientmeta;
                    return (
                      <Command.Item key={`c${c.id}`} value={`c${c.id}`} onSelect={() => go(() => navigate(`/kontakte/${c.id}`))} className={itemCls}>
                        <UserRound />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{m?.name || 'Ohne Namen'}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {[place(m?.zip, m?.city), m?.mobile || m?.tel, staff && c.lab?.name].filter(Boolean).join(' · ') || '–'}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                          {phaseLabel(c.phase)}
                          <PhaseMeter phase={c.phase} />
                        </span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}

              {dentistRows.length > 0 && (
                <Command.Group heading="Zahnärzte" className={groupCls}>
                  {dentistRows.map((d) => {
                    const m = d.dentistmeta;
                    return (
                      <Command.Item key={`d${d.id}`} value={`d${d.id}`} onSelect={() => go(() => navigate(`/zahnaerzte/${d.id}`))} className={itemCls}>
                        <Stethoscope />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{m?.praxisname || m?.name || 'Ohne Namen'}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {[m?.praxisname && m?.name, place(m?.zip, m?.city), m?.tel].filter(Boolean).join(' · ') || '–'}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{dentistPhaseLabel(d.phase)}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}

              {labRows.length > 0 && (
                <Command.Group heading="Labore" className={groupCls}>
                  {labRows.map((l) => (
                    <Command.Item key={`l${l.id}`} value={`l${l.id}`} onSelect={() => go(() => navigate(`/labore/${l.id}`))} className={itemCls}>
                      <FlaskConical />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {[l.labmeta?.contact_person, place(l.labmeta?.zip, l.labmeta?.city)].filter(Boolean).join(' · ') || '–'}
                        </span>
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {pages.length > 0 && (
                <Command.Group heading="Seiten" className={groupCls}>
                  {pages.map((i) => {
                    const Icon = NAV_ICON[i.id];
                    return (
                      <Command.Item key={i.id} value={`p-${i.id}`} onSelect={() => openItem(i)} className={itemCls}>
                        <Icon strokeWidth={1.75} />
                        <span className="flex-1 truncate">{i.label}</span>
                        {!i.to && (
                          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                            {i.newTab ? 'neuer Tab' : 'bisheriges CRM'}
                            <ArrowUpRight className="size-3.5" />
                          </span>
                        )}
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}
              {actions.length > 0 && (
                <Command.Group heading="Aktionen" className={groupCls}>
                  {actions.map((a) => (
                    <Command.Item key={a.id} value={`a-${a.id}`} onSelect={() => go(a.run)} className={itemCls}>
                      <a.icon />
                      <span className="flex-1 truncate">{a.label}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

            </Command.List>

            <div className="flex h-10 shrink-0 items-center gap-4 border-t border-border/70 px-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                wählen
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>
                  <CornerDownLeft className="size-3" />
                </Kbd>
                öffnen
              </span>
              {!searching && (has('contacts') || has('dentists')) && <span className="ml-auto">ab 2 Zeichen wird {has('contacts') ? 'in Kontakten' : 'in Zahnärzten'} gesucht</span>}
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
