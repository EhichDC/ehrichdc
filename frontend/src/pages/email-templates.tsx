import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Eye, Loader2, Pencil, Send } from 'lucide-react';
import {
  fillPlaceholders,
  MAIL_PLACEHOLDERS,
  parseShortDescription,
  useEmailTemplateActions,
  useEmailTemplates,
  type EmailDraft,
  type EmailTemplate,
  type MailAudience,
} from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input, Textarea } from '@/components/ui/input';
import { RichText } from '@/components/ui/rich-text';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip } from '@/components/ui/tooltip';
import { notify } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';

const GROUPS: { id: MailAudience; label: string }[] = [
  { id: 'Kontakt', label: 'An Kontakte' },
  { id: 'Labor', label: 'An Labore' },
  { id: 'Zahnarzt-Labor', label: 'An Zahnarzt-Labore' },
  { id: 'Weitere', label: 'Datenschutz und Weitere' },
];

/** Texte der automatischen E-Mails: bearbeiten, mit Beispieldaten ansehen, Testmail an sich selbst. */
export function EmailTemplatesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useEmailTemplates();
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<number | null>(null);

  const groups = useMemo(() => {
    const rows = [...(data ?? [])].sort((a, b) => (a.sort ?? 9999) - (b.sort ?? 9999));
    return GROUPS.map((g) => ({ ...g, items: rows.filter((t) => parseShortDescription(t.short_description).audience === g.id) })).filter((g) => g.items.length);
  }, [data]);
  const first = groups[0]?.items[0];
  const selected = (id ? data?.find((t) => String(t.id) === id) : null) ?? first ?? null;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const open = (t: EmailTemplate) => {
    if (t.id === selected?.id) return;
    if (dirty) setPending(t.id);
    else navigate(`/email-vorlagen/${t.id}`);
  };

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-8 pt-7">
      <PageHeader title="E-Mail-Vorlagen" description="Texte der E-Mails, die das CRM automatisch an Kontakte und Labore schickt." />

      {isError ? (
        <Card className="mt-6">
          <EmptyState title="Vorlagen konnten nicht geladen werden" />
        </Card>
      ) : (
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Card className="p-2 lg:sticky lg:top-4">
            <nav aria-label="Vorlagen">
              {isLoading
                ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="m-2 h-11" />)
                : groups.map((g) => (
                    <div key={g.id} className="mb-1 last:mb-0">
                      <h2 className="px-3 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">{g.label}</h2>
                      <ul>
                        {g.items.map((t) => {
                          const active = t.id === selected?.id;
                          return (
                            <li key={t.id}>
                              <button
                                type="button"
                                aria-current={active ? 'page' : undefined}
                                onClick={() => open(t)}
                                className={cn(
                                  'w-full cursor-pointer rounded-[10px] px-3 py-2 text-left transition-colors hover:bg-primary/5',
                                  active && 'bg-primary/10 hover:bg-primary/10',
                                )}
                              >
                                <span className={cn('line-clamp-2 text-[13px] leading-[18px]', active && 'font-medium')}>
                                  {parseShortDescription(t.short_description).text || t.name}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{t.name}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
            </nav>
          </Card>

          {selected ? (
            <TemplateEditor key={selected.id} template={selected} onDirtyChange={setDirty} />
          ) : isLoading ? (
            <Skeleton className="h-[560px]" />
          ) : (
            <Card>
              <EmptyState title="Keine Vorlagen vorhanden" />
            </Card>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        title="Änderungen verwerfen?"
        confirmLabel="Verwerfen"
        destructive
        onConfirm={() => {
          setDirty(false);
          navigate(`/email-vorlagen/${pending}`);
          setPending(null);
        }}
      >
        <p>Die Änderungen an dieser Vorlage sind noch nicht gespeichert.</p>
      </ConfirmDialog>
    </main>
  );
}

function draftOf(t: EmailTemplate): EmailDraft {
  return { subject: t.subject ?? '', body: t.body, footer: t.footer, short_description: t.short_description, description: t.description };
}

function TemplateEditor({ template: t, onDirtyChange }: { template: EmailTemplate; onDirtyChange: (dirty: boolean) => void }) {
  const { save, sendTest } = useEmailTemplateActions();
  const [saved, setSaved] = useState(() => draftOf(t));
  const [draft, setDraft] = useState(saved);
  const [tab, setTab] = useState('edit');
  // Präfix wie „[Kontakt] “ bleibt fest, damit die Vorlage in ihrer Gruppe bleibt.
  const prefix = saved.short_description.match(/^\s*\[[^\]]+\]\s*/)?.[0] ?? '';
  const label = draft.short_description.slice(prefix.length);
  const dirty = (Object.keys(draft) as (keyof EmailDraft)[]).some((k) => (draft[k] ?? '') !== (saved[k] ?? ''));
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const set = (k: keyof EmailDraft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  async function onSave() {
    try {
      await save.mutateAsync({ id: t.id, draft });
      setSaved(draft);
      notify.success('Vorlage gespeichert', parseShortDescription(draft.short_description).text || t.name);
    } catch {
      notify.error('Vorlage nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }
  async function onTest() {
    try {
      const to = await sendTest.mutateAsync({ id: t.id, draft });
      notify.success('Testmail verschickt', to ? `An ${to}` : undefined);
    } catch {
      notify.error('Testmail nicht verschickt', 'Bitte erneut versuchen.');
    }
  }

  /** Platzhalter an der Cursorposition einfügen, sonst ans Ende des Textes. */
  function insert(key: string) {
    const el = document.activeElement as HTMLElement | null;
    const inField = el?.closest('[data-mail-field]');
    if (inField && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el?.isContentEditable)) {
      document.execCommand('insertText', false, key);
      return;
    }
    setDraft((d) => ({ ...d, body: d.body + key }));
  }

  return (
    <Card className="min-w-0 p-0">
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-start justify-between gap-3 px-6 pb-2 pt-5">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold leading-6">{parseShortDescription(saved.short_description).text || t.name}</h2>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">{t.name}</p>
          </div>
          <TabsList>
            <TabsTrigger value="edit">
              <Pencil /> Bearbeiten
            </TabsTrigger>
            <TabsTrigger value="preview">
              <Eye /> Vorschau
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Breit: Felder links, rechte Spalte mit Versand-Infos und Platzhaltern. Schmal: alles untereinander. */}
        <TabsContent value="edit" className="grid gap-6 px-6 pb-6 pt-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid min-w-0 content-start gap-5">
            <div data-mail-field>
              <FormField label="Betreff">
                <Input value={draft.subject ?? ''} onChange={(e) => set('subject')(e.target.value)} />
              </FormField>
            </div>
            <div data-mail-field>
              <FormField label="Text">
                <RichText value={draft.body} onChange={set('body')} minHeight={340} />
              </FormField>
            </div>
            <div data-mail-field>
              <FormField label="Fußzeile" hint="Erscheint unter dem Text.">
                <RichText value={draft.footer} onChange={set('footer')} minHeight={90} />
              </FormField>
            </div>
          </div>

          <aside aria-label="Versand und Platzhalter" className="grid min-w-0 content-start gap-4 xl:sticky xl:top-0 xl:self-start">
            <div className="grid gap-4 rounded-xl bg-foreground/[0.03] p-4">
              <FormField label="Wann wird sie verschickt?" hint="Steht in der Liste links.">
                <Textarea rows={3} value={label} onChange={(e) => set('short_description')(prefix + e.target.value)} />
              </FormField>
              <FormField label="Notiz">
                <Textarea rows={2} value={draft.description} onChange={(e) => set('description')(e.target.value)} />
              </FormField>
            </div>

            <section aria-labelledby="placeholders" className="rounded-xl bg-foreground/[0.03] p-4">
              <h3 id="placeholders" className="text-[13px] font-semibold">
                Platzhalter
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Klick fügt an der Cursorposition ein, beim Versand setzt das CRM die echten Werte ein. Bedeutung beim Überfahren.</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {MAIL_PLACEHOLDERS.map((p) => (
                  <li key={p.key}>
                    <Tooltip content={p.label} side="top">
                      <button
                        type="button"
                        aria-label={`${p.key} einfügen: ${p.label}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insert(p.key)}
                        className="h-7 cursor-pointer rounded-md bg-card px-2 font-mono text-[12px] font-medium text-primary shadow-[var(--shadow-xs),0_0_0_1px_var(--surface-edge)] outline-none transition-[background-color,box-shadow] hover:bg-[color-mix(in_oklab,var(--primary)_8%,var(--card))] focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        {p.key}
                      </button>
                    </Tooltip>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </TabsContent>

        <TabsContent value="preview" className="px-6 py-5">
          <Preview draft={draft} />
        </TabsContent>
      </Tabs>

      {/* -bottom-8: main hat pb-8, Chrome heftet sonst 32px über dem Rand an und Inhalt scrollt darunter durch */}
      <div className="sticky -bottom-8 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-[inherit] bg-[var(--surface-glass-hi)] px-6 py-3 shadow-[0_-10px_24px_-16px_rgba(16,32,40,0.3)] backdrop-blur-xl backdrop-saturate-150">
        <span className="text-[13px] text-muted-foreground" aria-live="polite">
          {dirty ? 'Ungespeicherte Änderungen' : 'Alles gespeichert'}
        </span>
        <div className="flex flex-wrap gap-2">
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => setDraft(saved)}>
              Verwerfen
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onTest} disabled={sendTest.isPending}>
            {sendTest.isPending ? <Loader2 className="animate-spin" /> : <Send />}
            Testmail an mich
          </Button>
          <Button size="sm" onClick={onSave} disabled={!dirty || save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Beispielansicht mit eingesetzten Platzhaltern, ohne Skripte (sandbox). */
function Preview({ draft }: { draft: EmailDraft }) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:28px;background:#f4f5f6;font:14px/1.55 Helvetica,Arial,sans-serif;color:#222}
    .mail{max-width:580px;margin:0 auto;background:#fff;border-radius:8px;padding:28px 32px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
    a{color:#2ba6cb} h1{font-size:24px;line-height:1.25;color:#555} .footer{margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;color:#666;font-size:13px}
  </style></head><body><div class="mail">${fillPlaceholders(draft.body)}${draft.footer ? `<div class="footer">${fillPlaceholders(draft.footer)}</div>` : ''}</div></body></html>`;
  return (
    <div>
      <p className="text-[13px] text-muted-foreground">
        Betreff: <span className="font-medium text-foreground">{fillPlaceholders(draft.subject ?? '').replace(/<[^>]+>/g, '') || '–'}</span>
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">Mit Beispieldaten. Das echte Layout der Mail kann leicht abweichen.</p>
      <iframe title="Vorschau der E-Mail" sandbox="" srcDoc={doc} className="mt-3 h-[640px] w-full rounded-[12px] border border-border/70 bg-white" />
    </div>
  );
}
