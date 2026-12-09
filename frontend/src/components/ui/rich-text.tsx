import * as React from 'react';
import { Bold, Code2, Italic, Link2, List, ListOrdered, Unlink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Input, Textarea } from './input';

/**
 * Einfacher HTML-Editor (contentEditable). Bewusst ohne Schema-Editor: Vorlagen enthalten
 * Tabellen und Inline-Styles, die erhalten bleiben müssen. Für alles Weitere gibt es die HTML-Ansicht.
 */
export function RichText({
  value,
  onChange,
  id,
  className,
  minHeight = 180,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string;
  onChange: (html: string) => void;
  id?: string;
  className?: string;
  minHeight?: number;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const last = React.useRef<string | null>(null);
  const [source, setSource] = React.useState(false);
  const [linking, setLinking] = React.useState<{ url: string; range: Range | null } | null>(null);

  // Nur von außen kommende Werte ins DOM schreiben, sonst springt der Cursor.
  React.useLayoutEffect(() => {
    if (source || !ref.current || value === last.current) return;
    ref.current.innerHTML = clean(value);
    last.current = value;
  }, [value, source]);

  const emit = () => {
    const html = ref.current?.innerHTML ?? '';
    last.current = html;
    onChange(html);
  };
  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  function startLink() {
    const sel = window.getSelection();
    const range = sel && sel.rangeCount && ref.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    const a = range ? (range.startContainer.parentElement?.closest('a') ?? null) : null;
    setLinking({ url: a?.getAttribute('href') ?? 'https://', range });
  }
  function applyLink(e: React.FormEvent) {
    e.preventDefault();
    if (!linking) return;
    const sel = window.getSelection();
    ref.current?.focus();
    if (linking.range && sel) {
      sel.removeAllRanges();
      sel.addRange(linking.range);
    }
    const url = linking.url.trim();
    if (url && url !== 'https://') {
      if (sel?.isCollapsed) document.execCommand('insertHTML', false, `<a href="${escapeAttr(url)}">${escapeHtml(url)}</a>`);
      else document.execCommand('createLink', false, url);
    }
    setLinking(null);
    emit();
  }

  const tool = (label: string, icon: React.ReactNode, onClick: () => void, pressed?: boolean) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={source && label !== 'HTML-Quelltext'}
      // mousedown verhindern, damit die Auswahl im Editor erhalten bleibt
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(pressed && 'bg-primary/10 text-primary')}
    >
      {icon}
    </Button>
  );

  return (
    <div
      className={cn(
        'well overflow-hidden rounded-[12px] focus-within:shadow-[0_0_0_1.5px_var(--primary),0_0_0_5px_color-mix(in_oklab,var(--primary)_14%,transparent)]',
        invalid && 'shadow-[0_0_0_1px_var(--destructive)]',
        className,
      )}
    >
      <div role="toolbar" aria-label="Formatierung" className="flex items-center gap-0.5 border-b border-[var(--plate-edge)] px-1.5 py-1">
        {tool('Fett', <Bold />, () => exec('bold'))}
        {tool('Kursiv', <Italic />, () => exec('italic'))}
        {tool('Aufzählung', <List />, () => exec('insertUnorderedList'))}
        {tool('Nummerierte Liste', <ListOrdered />, () => exec('insertOrderedList'))}
        {tool('Link', <Link2 />, startLink)}
        {tool('Link entfernen', <Unlink />, () => exec('unlink'))}
        <span className="mx-1 h-4 w-px bg-border" aria-hidden />
        {tool('HTML-Quelltext', <Code2 />, () => setSource((s) => !s), source)}
        {linking && (
          <form onSubmit={applyLink} className="ml-auto flex items-center gap-1.5">
            <Input
              autoFocus
              aria-label="Adresse des Links"
              className="h-7 w-[260px] text-[13px]"
              value={linking.url}
              onChange={(e) => setLinking({ ...linking, url: e.target.value })}
              onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), setLinking(null))}
            />
            <Button type="submit" size="sm" className="h-7">
              Übernehmen
            </Button>
          </form>
        )}
      </div>
      {source ? (
        <Textarea
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          spellCheck={false}
          className="block w-full resize-y rounded-none border-0 font-mono text-[12.5px] leading-5 shadow-none focus-visible:shadow-none"
          style={{ minHeight }}
          value={value}
          onChange={(e) => {
            last.current = null;
            onChange(e.target.value);
          }}
        />
      ) : (
        <div
          ref={ref}
          id={id}
          role="textbox"
          aria-multiline
          aria-invalid={invalid}
          aria-describedby={describedBy}
          contentEditable
          suppressContentEditableWarning
          onInput={emit}
          className="rich-text max-h-[520px] overflow-y-auto px-3.5 py-3 text-sm leading-6 outline-none [&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
          style={{ minHeight }}
        />
      )}
    </div>
  );
}

/** Skripte und Event-Handler entfernen, bevor HTML in den Editor kommt. */
function clean(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  doc.querySelectorAll('script,iframe,object,embed').forEach((n) => n.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const a of [...el.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
  });
  return doc.body.innerHTML;
}
const escapeHtml = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
const escapeAttr = (s: string) => escapeHtml(s).replace(/"/g, '&quot;');
