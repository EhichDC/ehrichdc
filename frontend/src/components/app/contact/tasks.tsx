import { useState, type FormEvent } from 'react';
import { Check, ChevronRight, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTaskActions } from '@/api/hooks';
import type { RecordKind } from '@/api/hooks';
import type { Task } from '@/api/types';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { DragHandle, SortableList, type HandleProps } from '@/components/ui/sortable-list';
import { notify } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { Section } from './section';

/** Automatisch angelegte Aufgaben können lang werden; so bleibt der Rest des Kontakts im Blick. */
const LIMIT = 5;

export function TasksSection({ c, canDelete, kind = 'contact' }: { c: { id: number; tasks: Task[] }; canDelete: boolean; kind?: RecordKind }) {
  const { create, update, toggle, remove, sort } = useTaskActions(c.id, kind);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<{ id: number; title: string } | null>(null);
  const tasks = [...c.tasks].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const openTasks = tasks.filter((t) => !t.completed_at);
  const doneTasks = tasks.filter((t) => t.completed_at);
  const open = openTasks.length;
  const [expanded, setExpanded] = useState(false);
  const [long, setLong] = useState<Set<number>>(new Set());
  const shown = expanded ? openTasks : openTasks.filter((t, i) => i < LIMIT || t.id === editing?.id);
  const hidden = openTasks.length - shown.length;

  const fail = () => notify.error('Aufgabe nicht gespeichert', 'Bitte erneut versuchen.');

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await create.mutateAsync(title.trim());
      setTitle('');
      setExpanded(true);
    } catch {
      fail();
    }
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing?.title.trim()) return;
    try {
      await update.mutateAsync({ id: editing.id, title: editing.title.trim() });
      setEditing(null);
    } catch {
      fail();
    }
  }

  // Eingeklappt ist nur ein Teil sichtbar: die verschobenen Aufgaben nehmen die Plätze der sichtbaren ein, der Rest bleibt stehen
  function reorder(next: Task[]) {
    const slots = shown.map((t) => openTasks.indexOf(t));
    const all = [...openTasks];
    slots.forEach((slot, i) => (all[slot] = next[i]));
    sort.mutate(
      [...all, ...doneTasks].map((t) => t.id),
      { onError: () => notify.error('Reihenfolge nicht gespeichert', 'Bitte erneut versuchen.') },
    );
  }

  // Automatisch angelegte Aufgaben sind oft mehrzeilige Anleitungen: zwei Zeilen zeigen, Rest auf Wunsch
  const row = (t: Task, handle?: HandleProps) =>
    editing?.id === t.id ? (
      <div>
        <form onSubmit={saveEdit} className="flex items-center gap-2 py-1">
          <Input
            autoFocus
            aria-label="Aufgabe bearbeiten"
            value={editing.title}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
          />
          <Button type="submit" size="icon-sm" aria-label="Speichern" disabled={update.isPending}>
            <Check />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Abbrechen" onClick={() => setEditing(null)}>
            <X />
          </Button>
        </form>
      </div>
    ) : (
      <div className="group flex items-start gap-2.5 py-1.5">
        <span className="flex h-5 shrink-0 items-center">
          <Checkbox
            id={`task-${t.id}`}
            checked={!!t.completed_at}
            disabled={toggle.isPending && toggle.variables === t.id}
            onCheckedChange={() => toggle.mutate(t.id, { onError: fail })}
          />
        </span>
        <div className="min-w-0 flex-1">
          <label
            htmlFor={`task-${t.id}`}
            className={cn(
              'block cursor-pointer leading-5',
              !long.has(t.id) && 'line-clamp-2',
              t.completed_at && 'text-muted-foreground line-through decoration-muted-foreground/50',
            )}
          >
            {t.title}
          </label>
          {t.title.length > 90 && (
            <button
              type="button"
              className="cursor-pointer text-[12px] font-medium text-muted-foreground hover:text-primary-dark"
              onClick={() => setLong((x) => (x.has(t.id) ? new Set([...x].filter((i) => i !== t.id)) : new Set(x).add(t.id)))}
            >
              {long.has(t.id) ? 'weniger' : 'ganz lesen'}
            </button>
          )}
        </div>
        <div className="-my-1 flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          {handle && <DragHandle handle={handle} label={`„${t.title}“ verschieben`} className="size-7" />}
          <Button variant="ghost" size="icon-sm" aria-label={`„${t.title}“ bearbeiten`} onClick={() => setEditing({ id: t.id, title: t.title })}>
            <Pencil />
          </Button>
          {canDelete && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`„${t.title}“ löschen`}
              onClick={() => remove.mutate(t.id, { onSuccess: () => notify.success('Aufgabe gelöscht'), onError: fail })}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </div>
    );

  return (
    <Section title={open ? `Aufgaben · ${open} offen` : 'Aufgaben'}>
      <form onSubmit={add} className="flex gap-2">
        <Input placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" variant="outline" size="icon" aria-label="Aufgabe hinzufügen" disabled={!title.trim() || create.isPending}>
          {create.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
        </Button>
      </form>
      {shown.length > 1 ? (
        <SortableList
          label="Offene Aufgaben, sortierbar"
          className="mt-2 grid"
          items={shown}
          onReorder={(_ids, next) => reorder(next)}
          renderItem={(t, handle) => row(t, handle)}
        />
      ) : (
        <ul className="mt-2 grid">
          {shown.map((t) => (
            <li key={t.id}>{row(t)}</li>
          ))}
        </ul>
      )}
      {(hidden > 0 || (expanded && openTasks.length > LIMIT)) && (
        <Button variant="ghost" size="sm" className="-ml-2 mt-1 text-muted-foreground" onClick={() => setExpanded((x) => !x)}>
          {expanded ? 'Weniger anzeigen' : `${hidden} weitere anzeigen`}
        </Button>
      )}
      {doneTasks.length > 0 && (
        <Collapsible className="mt-1">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="group -ml-2 text-muted-foreground">
              <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
              {doneTasks.length} erledigt
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="grid">
              {doneTasks.map((t) => (
                <li key={t.id}>{row(t)}</li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Section>
  );
}
