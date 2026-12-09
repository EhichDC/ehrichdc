import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Link2, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useLinkActions, useLinks, type LinkItem } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input, InputGroup } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { DragHandle, SortableList } from '@/components/ui/sortable-list';
import { notify } from '@/components/ui/toaster';

/** Links fürs Team: Lesezeichen mit optionalem übergeordnetem Link, frei sortierbar. */
export function LinksPage() {
  const { data, isLoading, isError } = useLinks();
  const { save, remove, sort } = useLinkActions();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Partial<LinkItem> | null>(null);
  const [deleting, setDeleting] = useState<LinkItem | null>(null);

  const links = data ?? [];
  const byId = useMemo(() => new Map(links.map((l) => [l.id, l])), [links]);
  const q = query.trim().toLowerCase();
  const filtered = q ? links.filter((l) => l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q)) : links;

  const row = (l: LinkItem, handle?: Parameters<typeof DragHandle>[0]['handle']) => {
    const parent = l.parent_id ? byId.get(l.parent_id) : null;
    return (
      <div className="group grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-2 py-2 hover:bg-primary/4">
        {handle ? <DragHandle handle={handle} label={`„${l.title}“ verschieben`} /> : <span />}
        <div className="min-w-0">
          <b className="block truncate font-medium">{l.title}</b>
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-[13px] text-primary-dark hover:underline">
            <span className="truncate">{l.url}</span>
            <ExternalLink className="size-3 shrink-0" />
          </a>
          {parent && <span className="ml-2 text-[13px] text-muted-foreground">· unter „{parent.title}“</span>}
        </div>
        <div className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <Button variant="ghost" size="icon-sm" aria-label={`„${l.title}“ bearbeiten`} onClick={() => setEditing(l)}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`„${l.title}“ löschen`} onClick={() => setDeleting(l)}>
            <Trash2 />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader
        title="Links"
        description={isLoading ? 'Lädt …' : `${links.length} Links`}
        actions={
          <>
            <InputGroup
              look="glass"
              icon={<Search />}
              placeholder="Titel oder Adresse"
              aria-label="Links durchsuchen"
              className="w-[260px]"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            />
            <Button onClick={() => setEditing({})}>
              <Plus /> Neuer Link
            </Button>
          </>
        }
      />

      <Card className="mt-6 max-w-[860px] p-1.5">
        {isLoading ? (
          <div className="grid gap-2 p-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState title="Links konnten nicht geladen werden" />
        ) : !filtered.length ? (
          <EmptyState icon={<Link2 />} title={q ? 'Nichts gefunden' : 'Noch keine Links'}>
            {q ? `Kein Link passt zu „${query.trim()}“.` : 'Legen Sie häufig gebrauchte Adressen hier ab.'}
          </EmptyState>
        ) : q ? (
          // Während der Suche nicht sortierbar: die Reihenfolge gilt für die ganze Liste
          <ul aria-label="Links">
            {filtered.map((l) => (
              <li key={l.id}>{row(l)}</li>
            ))}
          </ul>
        ) : (
          <SortableList
            label="Links, sortierbar"
            items={links}
            onReorder={(ids) => sort.mutate(ids, { onError: () => notify.error('Reihenfolge nicht gespeichert', 'Bitte erneut versuchen.') })}
            renderItem={(l, handle) => row(l, handle)}
          />
        )}
      </Card>

      {editing && (
        <LinkDialog
          link={editing}
          parents={links.filter((l) => l.id !== editing.id)}
          pending={save.isPending}
          onClose={() => setEditing(null)}
          onSave={async (v) => {
            try {
              await save.mutateAsync({ ...v, id: editing.id });
              notify.success(editing.id ? 'Link gespeichert' : 'Link angelegt', v.title);
              setEditing(null);
            } catch {
              notify.error('Link nicht gespeichert', 'Bitte erneut versuchen.');
            }
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`„${deleting?.title ?? ''}“ löschen?`}
        confirmLabel="Link löschen"
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.id);
            notify.success('Link gelöscht');
            setDeleting(null);
          } catch {
            notify.error('Link nicht gelöscht', 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>Der Link verschwindet für alle. Untergeordnete Links bleiben erhalten.</p>
      </ConfirmDialog>
    </main>
  );
}

function LinkDialog({
  link,
  parents,
  pending,
  onClose,
  onSave,
}: {
  link: Partial<LinkItem>;
  parents: LinkItem[];
  pending: boolean;
  onClose: () => void;
  onSave: (v: { title: string; url: string; parent_id: number | null }) => void;
}) {
  const [title, setTitle] = useState(link.title ?? '');
  const [url, setUrl] = useState(link.url ?? '');
  const [parent, setParent] = useState<string | null>(link.parent_id ? String(link.parent_id) : null);
  const [touched, setTouched] = useState(false);
  const errors = { title: !title.trim() ? 'Bitte einen Titel eingeben.' : null, url: !url.trim() ? 'Bitte eine Adresse eingeben.' : null };

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.title || errors.url) return;
    onSave({ title: title.trim(), url: url.trim(), parent_id: parent ? Number(parent) : null });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(520px,calc(100vw-32px))]">
        <DialogTitle>{link.id ? 'Link bearbeiten' : 'Neuer Link'}</DialogTitle>
        <DialogDescription>Für alle im Team sichtbar.</DialogDescription>
        <form id="link-form" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <FormField label="Titel" required error={touched ? errors.title : null}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </FormField>
          <FormField label="Adresse" required error={touched ? errors.url : null}>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" />
          </FormField>
          <FormField label="Übergeordneter Link">
            <Combobox
              options={[{ value: 'none', label: 'Keiner' }, ...parents.map((p) => ({ value: String(p.id), label: p.title, hint: p.url }))]}
              value={parent ?? 'none'}
              onChange={(v) => setParent(v && v !== 'none' ? v : null)}
              placeholder="Keiner"
              searchPlaceholder="Link suchen …"
            />
          </FormField>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button type="submit" form="link-form" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
