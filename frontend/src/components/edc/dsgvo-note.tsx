import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate, parseDate } from '@/lib/format';

export interface DsgvoNoteProps {
  acceptedAt: string | null;
  deletionAt: string | null;
  requestedDeletionAt: string | null;
  className?: string;
}

/** Einwilligung und Löschfrist sichtbar am Kontakt (Grundsatz 3). */
export function DsgvoNote({ acceptedAt, deletionAt, requestedDeletionAt, className }: DsgvoNoteProps) {
  const accepted = parseDate(acceptedAt);
  const deletion = parseDate(deletionAt);
  const requested = parseDate(requestedDeletionAt);

  let Icon = ShieldQuestion;
  let title = 'Keine Einwilligung hinterlegt';
  let text = 'Vor der Weitergabe an ein Labor die Einwilligung einholen.';
  let tone = 'text-highlight-ink';

  if (requested) {
    Icon = ShieldAlert;
    title = 'Löschung beantragt';
    text = `Beantragt am ${formatDate(requested)}${deletion ? ` · wird am ${formatDate(deletion)} gelöscht` : ''}`;
    tone = 'text-destructive';
  } else if (accepted) {
    Icon = ShieldCheck;
    title = 'Einwilligung liegt vor';
    text = `Erteilt am ${formatDate(accepted)}${deletion ? ` · wird am ${formatDate(deletion)} automatisch gelöscht` : ''}`;
    tone = 'text-primary-dark';
  }

  return (
    <div className={cn('glass flex items-start gap-3 rounded-[16px] px-4 py-3.5 shadow-card', className)}>
      <span
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-b from-phase-1 to-phase-2 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_15%,transparent)] [&_svg]:size-[18px]',
          tone,
        )}
      >
        <Icon strokeWidth={1.75} />
      </span>
      <div>
        <b className="font-medium">{title}</b>
        <p className="num mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
