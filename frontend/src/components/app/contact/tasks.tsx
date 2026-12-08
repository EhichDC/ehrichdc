import { useState, type FormEvent } from 'react';
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTaskActions } from '@/api/hooks';
import type { RecordKind } from '@/api/hooks';
import type { Task } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { Section } from './section';

/** Automatisch angelegte Aufgaben können lang werden; so bleibt der Rest des Kontakts im Blick. */
const LIMIT = 5;

export function TasksSection({ c, canDelete, kind = 'contact' }: { c: { id: number; tasks: Task[] }; canDelete: boolean; kind?: RecordKind }) {
  const { create, update, toggle, remove } = useTaskActions(c.id, kind);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<{ id: number; title: string } | null>(null);
  const tasks = [...c.tasks].sort((a, b) => Number(!!a.completed_at) - Number(!!b.completed_at) || (a.order ?? 0) - (b.order ?? 0));
  const open = tasks.filter((t) => !t.completed_at).length;
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? tasks : tasks.filter((t, i) => i < LIMIT || t.id === editing?.id);
  const hidden = tasks.length - shown.length;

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

  return (
    <Section title={open ? `Aufgaben · ${open} offen` : 'Aufgaben'}>
      <form onSubmit={add} className="flex gap-2">
        <Input placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" variant="outline" size="icon" aria-label="Aufgabe hinzufügen" disabled={!title.trim() || create.isPending}>
          {create.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
        </Button>
      </form>
      <ul className="mt-2 grid">
        {shown.map((t: Task) =>
          editing?.id === t.id ? (
            <li key={t.id}>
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
            </li>
          ) : (
            <li key={t.id} className="group flex min-h-9 items-center gap-2.5">
              <Checkbox
                id={`task-${t.id}`}
                checked={!!t.completed_at}
                disabled={toggle.isPending && toggle.variables === t.id}
                onCheckedChange={() => toggle.mutate(t.id, { onError: fail })}
              />
              <label htmlFor={`task-${t.id}`} className={cn('min-w-0 flex-1 cursor-pointer', t.completed_at && 'text-muted-foreground line-through decoration-muted-foreground/50')}>
                {t.title}
              </label>
              <div className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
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
            </li>
          ),
        )}
      </ul>
      {(hidden > 0 || (expanded && tasks.length > LIMIT)) && (
        <Button variant="ghost" size="sm" className="-ml-2 mt-1 text-muted-foreground" onClick={() => setExpanded((x) => !x)}>
          {expanded ? 'Weniger anzeigen' : `${hidden} weitere anzeigen`}
        </Button>
      )}
    </Section>
  );
}
