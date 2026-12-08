import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button, Kbd } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Tooltip } from '@/components/ui/tooltip';

const fmt = new Intl.NumberFormat('de-DE');

export interface RecordNavProps {
  /** 1-basiert, über alle Seiten der Liste */
  position: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
}

/** „3 von 41“ mit Pfeilen: Wer eine gefilterte Liste abtelefoniert, wechselt so ohne Umweg über die Tabelle. */
export function RecordNav({ position, total, onPrev, onNext }: RecordNavProps) {
  return (
    <div className="flex items-center gap-1.5">
      <ButtonGroup>
        <Tooltip content={<>Vorheriger Kontakt <Kbd>K</Kbd></>} side="bottom">
          <Button variant="ghost" size="icon-sm" aria-label="Vorheriger Kontakt" disabled={!onPrev} onClick={onPrev}>
            <ChevronUp />
          </Button>
        </Tooltip>
        <Tooltip content={<>Nächster Kontakt <Kbd>J</Kbd></>} side="bottom">
          <Button variant="ghost" size="icon-sm" aria-label="Nächster Kontakt" disabled={!onNext} onClick={onNext}>
            <ChevronDown />
          </Button>
        </Tooltip>
      </ButtonGroup>
      <span className="num text-[13px] text-muted-foreground" aria-live="polite">
        {fmt.format(position)} von {fmt.format(total)}
      </span>
    </div>
  );
}
