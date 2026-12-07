import { Badge } from '@/components/ui/badge';
import { formatDay, formatTime, isSameDay, parseDate } from '@/lib/format';

/**
 * "Nächster Schritt" je Kontakt: Wiedervorlage (employee_dates) vor Labor-Termin (dates).
 * Ocker heißt immer: braucht Aufmerksamkeit (Grundsatz 2).
 */
export function NextStep({ empDate, labDate, now = new Date() }: { empDate: string | null; labDate: string | null; now?: Date }) {
  const emp = parseDate(empDate);
  const lab = parseDate(labDate);

  if (emp) {
    if (isSameDay(emp, now)) return <Badge variant="due">Heute {formatTime(emp)}</Badge>;
    if (emp < now) return <Badge variant="due">seit {formatDay(emp)}</Badge>;
    return <span className="num whitespace-nowrap text-muted-foreground">Wiedervorlage {formatDay(emp)}</span>;
  }
  if (lab && lab >= now) {
    return <Badge variant="ok">Termin {formatDay(lab)}, {formatTime(lab)}</Badge>;
  }
  return <span className="text-muted-foreground/70">–</span>;
}
