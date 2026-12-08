import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import logoUrl from '@/assets/edc-logo.svg';
import { formatDate, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface PrintBlock {
  title: string;
  rows?: [label: string, value: ReactNode][];
  list?: ReactNode[];
  /** Kurze Antworten (Ja/Nein): schmale Wertespalte, die Fragen bekommen den Platz. */
  answers?: boolean;
  /** Freitext unter den Zeilen. */
  after?: ReactNode;
  /** Text, wenn der Block nichts enthält. Ohne ihn entfällt ein leerer Block. */
  empty?: string;
  wide?: boolean;
}

/*
 * Solange das Blatt eingehängt ist, druckt der Browser nur das Blatt, auch bei Strg/⌘+P.
 * Die App selbst (Seitenleiste, geteilte Ansicht, Glas, Schatten) ergibt auf Papier keinen Sinn.
 */
const PRINT_CSS = `@media print {
  body > *:not(.print-sheet) { display: none !important; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
}
@page { size: A4; margin: 14mm 16mm; }`;

/** Druckansicht eines Datensatzes. Am Bildschirm unsichtbar. */
export function PrintSheet({ kind, title, subtitle, blocks }: { kind: string; title: string; subtitle?: ReactNode; blocks: PrintBlock[] }) {
  const now = new Date();
  const shown = blocks.filter((b) => b.rows?.length || b.list?.length || b.empty);

  return createPortal(
    <div className="print-sheet hidden font-sans text-[10pt] leading-[1.45] text-black print:block">
      <style>{PRINT_CSS}</style>
      <header className="flex items-end justify-between gap-6 border-b border-black/25 pb-3">
        <img src={logoUrl} alt="EDC" className="h-11 w-auto" />
        <p className="text-right text-[8.5pt] leading-tight text-black/60">
          {kind}
          <br />
          gedruckt am {formatDate(now)}, {formatTime(now)} Uhr
        </p>
      </header>

      <h1 className="mt-5 font-display text-[19pt] font-semibold leading-tight tracking-[-0.01em]">{title}</h1>
      {subtitle && <p className="mt-1 text-black/70">{subtitle}</p>}

      {/* halbe Blöcke fließen in zwei Spalten (kein Loch neben einem hohen Block), breite folgen darunter */}
      <div className="mb-5 mt-6 columns-2 gap-9">{shown.filter((b) => !b.wide).map(block)}</div>
      {shown.filter((b) => b.wide).map(block)}
    </div>,
    document.body,
  );
}

/** Lange Aufgaben- und Notizlisten dürfen über die Seite laufen, nur die Überschrift bleibt bei ihrem Inhalt. */
function block(b: PrintBlock) {
  return (
    <section key={b.title} className={cn('mb-5', !b.wide && 'break-inside-avoid')}>
      <h2 className="mb-1.5 break-after-avoid border-b border-black/15 pb-1 text-[8pt] font-semibold uppercase tracking-[0.08em] text-black/55">{b.title}</h2>
      {b.rows?.length ? (
        <dl className={cn('grid gap-x-3 gap-y-0.5', b.answers ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,38%)_minmax(0,1fr)]')}>
          {b.rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-black/60">{k}</dt>
              <dd className="whitespace-pre-line break-words">{v}</dd>
            </div>
          ))}
        </dl>
      ) : b.list?.length ? (
        <ul className="grid gap-1.5">
          {b.list.map((item, i) => (
            <li key={i} className="break-inside-avoid">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-black/55">{b.empty}</p>
      )}
      {b.after && <div className="mt-2">{b.after}</div>}
    </section>
  );
}

/** Aufgabe mit Kästchen zum Abhaken auf Papier. */
export function PrintTask({ title, done }: { title: string; done: boolean }) {
  return (
    <span className="flex items-start gap-2">
      <span className="mt-[3px] grid size-[11px] shrink-0 place-items-center rounded-[2px] border border-black/55 text-[8pt] leading-none">
        {done ? '✓' : ''}
      </span>
      <span className={cn('whitespace-pre-line', done && 'text-black/50 line-through')}>{title}</span>
    </span>
  );
}

/** Notiz mit Verfasser und Zeitpunkt. */
export function PrintNote({ who, at, text }: { who: string; at: Date | null; text: string }) {
  return (
    <>
      <span className="text-[8.5pt] text-black/60">
        <b className="font-semibold text-black">{who}</b>
        {at && ` · ${formatDate(at)}, ${formatTime(at)} Uhr`}
      </span>
      <span className="block whitespace-pre-line">{text}</span>
    </>
  );
}
