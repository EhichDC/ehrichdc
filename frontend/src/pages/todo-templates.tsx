import { useState, type FormEvent } from 'react';
import { Check, ListChecks, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTodoTemplateActions, useTodoTemplates, type TodoTemplate } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { DragHandle, SortableList } from '@/components/ui/sortable-list';
import { notify } from '@/components/ui/toaster';

/** Aufgaben, die jeder neue Kontakt automatisch bekommt, getrennt nach Telefonservice ja/nein. */
export function TodoTemplatesPage() {
  const { data, isLoading, isError } = useTodoTemplates();
  const [deleting, setDeleting] = useState<TodoTemplate | null>(null);
  const { remove } = useTodoTemplateActions();

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader title="ToDo-Vorlagen" description="Jeder neue Kontakt bekommt die Aufgaben seiner Liste. Bestehende Kontakte ändern sich nicht." />

      {isError ? (
        <Card className="mt-6 max-w-[1180px]">
          <EmptyState title="Vorlagen konnten nicht geladen werden" />
        </Card>
      ) : (
        <div className="mt-6 grid max-w-[1180px] gap-5 lg:grid-cols-2">
          <TemplateList
            queued
            title="Mit Telefonservice"
            hint="Für Kontakte in der Verwaltungsschleife"
            items={data?.withWaiting}
            loading={isLoading}
            onDelete={setDeleting}
          />
          <TemplateList
            queued={false}
            title="Ohne Telefonservice"
            hint="Für Kontakte, die direkt ans Labor gehen"
            items={data?.withoutWaiting}
            loading={isLoading}
            onDelete={setDeleting}
          />
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Vorlage löschen?"
        confirmLabel="Vorlage löschen"
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.id);
            notify.success('Vorlage gelöscht', deleting!.title);
            setDeleting(null);
          } catch {
            notify.error('Vorlage nicht gelöscht', 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>„{deleting?.title}“ wird neuen Kontakten nicht mehr zugewiesen. Bereits angelegte Aufgaben bleiben.</p>
      </ConfirmDialog>
    </main>
  );
}

function TemplateList({
  queued,
  title,
  hint,
  items,
  loading,
  onDelete,
}: {
  queued: boolean;
  title: string;
  hint: string;
  items: TodoTemplate[] | undefined;
  loading: boolean;
  onDelete: (t: TodoTemplate) => void;
}) {
  const { save, sort } = useTodoTemplateActions();
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<{ id: number; title: string } | null>(null);
  const isQueued = queued ? 1 : 0;

  async function add(e: FormEvent) {
    e.preventDefault();
    const t = draft.trim();
    if (!t) return;
    try {
      await save.mutateAsync({ title: t, is_queued: isQueued });
      setDraft('');
    } catch {
      notify.error('Vorlage nicht angelegt', 'Bitte erneut versuchen.');
    }
  }

  async function commitEdit() {
    if (!editing) return;
    const t = editing.title.trim();
    const before = items?.find((i) => i.id === editing.id)?.title;
    if (!t || t === before) return setEditing(null);
    try {
      await save.mutateAsync({ id: editing.id, title: t, is_queued: isQueued });
      setEditing(null);
    } catch {
      notify.error('Vorlage nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  const headingId = `todo-${queued ? 'mit' : 'ohne'}`;

  return (
    <Card className="flex flex-col p-5" aria-labelledby={headingId}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-[15px] font-semibold">
          {title}
        </h2>
        {items && <span className="text-[13px] tabular-nums text-muted-foreground">{items.length} Aufgaben</span>}
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>

      <form onSubmit={add} className="mt-4 flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Neue Aufgabe" aria-label={`Neue Aufgabe ${title.toLowerCase()}`} />
        <Button type="submit" variant="outline" disabled={!draft.trim() || (save.isPending && !editing)}>
          {save.isPending && !editing ? <Loader2 className="animate-spin" /> : <Plus />}
          Hinzufügen
        </Button>
      </form>

      <div className="-mx-2 mt-3">
        {loading ? (
          <div className="grid gap-2 px-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : !items?.length ? (
          <EmptyState icon={<ListChecks />} title="Noch keine Vorlagen">
            Neue Kontakte bekommen dann keine Aufgaben.
          </EmptyState>
        ) : (
          <SortableList
            label={`${title}, sortierbar`}
            items={items}
            onReorder={(ids) => sort.mutate({ queued, ids }, { onError: () => notify.error('Reihenfolge nicht gespeichert', 'Bitte erneut versuchen.') })}
            renderItem={(t, handle) =>
              editing?.id === t.id ? (
                <form
                  className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-2 px-2 py-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitEdit();
                  }}
                >
                  <span className="text-right text-[13px] tabular-nums text-muted-foreground">{items.indexOf(t) + 1}.</span>
                  <Input
                    autoFocus
                    value={editing.title}
                    aria-label="Aufgabe bearbeiten"
                    onChange={(e) => setEditing({ id: t.id, title: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setEditing(null))}
                  />
                  <div className="flex">
                    <Button type="submit" variant="ghost" size="icon-sm" aria-label="Speichern" disabled={save.isPending}>
                      {save.isPending ? <Loader2 className="animate-spin" /> : <Check />}
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Abbrechen" onClick={() => setEditing(null)}>
                      <X />
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="group grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-2 rounded-[12px] px-2 py-1.5 hover:bg-primary/4">
                  <DragHandle handle={handle} label={`„${t.title}“ verschieben`} />
                  <span className="min-w-0 text-sm">
                    <span className="mr-2 inline-block w-6 text-right text-[13px] tabular-nums text-muted-foreground">{items.indexOf(t) + 1}.</span>
                    {t.title}
                  </span>
                  <div className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                    <Button variant="ghost" size="icon-sm" aria-label={`„${t.title}“ bearbeiten`} onClick={() => setEditing({ id: t.id, title: t.title })}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={`„${t.title}“ löschen`} onClick={() => onDelete(t)}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              )
            }
          />
        )}
      </div>
    </Card>
  );
}
