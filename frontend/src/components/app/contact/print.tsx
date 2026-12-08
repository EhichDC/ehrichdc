import { useCallback, type RecordKind } from '@/api/hooks';
import { realBirthday, type DentistDetail } from '@/api/dentists';
import type { ContactDetail, Note, PatientDate, Task } from '@/api/types';
import { PrintNote, PrintSheet, PrintTask, type PrintBlock } from '@/components/app/print-sheet';
import { formatDate, formatDay, formatTime, htmlToText, parseDate } from '@/lib/format';
import { dentistPhaseLabel, phaseLabel } from '@/lib/phases';
import { CONTACT_QUESTIONS, DENTIST_QUESTIONS, answerLabel } from '@/lib/questions';
import { noteAuthor } from './history';

type Row = [string, string | null | undefined | false];
const rows = (r: Row[]) => r.filter((x): x is [string, string] => !!x[1]);
const address = (street?: string | null, zip?: string | null, city?: string | null) =>
  [street, [zip, city].filter(Boolean).join(' ')].filter(Boolean).join('\n') || null;

/** Freitext unter den Fragen (Spalte `insurance`). */
const FreeText = ({ label, text }: { label: string; text?: string | null }) => (
  <p>
    <span className="text-black/60">{label}</span>
    <span className="block whitespace-pre-line">{text?.trim() || '–'}</span>
  </p>
);

function dateItems(dates: PatientDate[], label: (d: PatientDate) => string | null | undefined, callback: string | undefined) {
  const items = dates
    .map((d) => ({ d, at: parseDate(d.date), until: parseDate(d.end ?? null) }))
    .filter((x) => x.at)
    .sort((a, b) => b.at!.getTime() - a.at!.getTime())
    .map(({ d, at, until }) => (
      <>
        <b className="num font-semibold">
          {formatDay(at!)}
          {at!.getFullYear()}, {formatTime(at!)}
          {until && until > at! && `–${formatTime(until)}`} Uhr
        </b>
        {label(d) && <span className="text-black/60"> · {label(d)}</span>}
        {d.text && d.text !== '...' && <span className="block text-black/70">{d.text}</span>}
      </>
    ));
  if (callback) items.unshift(<b className="font-semibold">Rückruf am {callback} Uhr</b>);
  return items;
}

function taskItems(tasks: Task[]) {
  const sorted = [...tasks].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return [...sorted.filter((t) => !t.completed_at), ...sorted.filter((t) => t.completed_at)].map((t) => <PrintTask title={t.title} done={!!t.completed_at} />);
}

function noteItems(notes: Note[]) {
  return [...notes]
    .sort((a, b) => (parseDate(b.created_at)?.getTime() ?? 0) - (parseDate(a.created_at)?.getTime() ?? 0))
    .map((n) => <PrintNote who={noteAuthor(n)} at={parseDate(n.created_at)} text={htmlToText(n.msg)} />);
}

/** Rückruf nur, wenn die Ansicht ihn auch zeigt (sonst fragt sie den Server nicht). */
function useCallbackText(id: number, enabled: boolean, kind: RecordKind) {
  const q = useCallback(id, enabled, kind);
  return enabled && q.data ? q.data : undefined;
}

/** Kontaktblatt wie im alten CRM: alles, was am Bildschirm steht, ohne Eingabefelder. */
export function ContactPrint({ c, isStaff, canSeeEmail }: { c: ContactDetail; isStaff: boolean; canSeeEmail: boolean }) {
  const m = c.patientmeta;
  const l = c.lab;
  const created = parseDate(c.created_at);
  const callback = useCallbackText(c.id, isStaff, 'contact');
  const preferred = [
    c.workday_from && c.workday_till && `werktags ${c.workday_from}–${c.workday_till} Uhr`,
    c.weekend_from && c.weekend_till && `samstags ${c.weekend_from}–${c.weekend_till} Uhr`,
  ]
    .filter(Boolean)
    .join(', ');

  const blocks: PrintBlock[] = [
    {
      title: 'Kontaktdaten',
      rows: rows([
        ['Telefon', m?.tel],
        ['Mobil', m?.mobile],
        ['E-Mail', canSeeEmail && m?.email],
        ['Adresse', address(m?.street, m?.zip, m?.city)],
        ['Erreichbar', preferred],
        ['Anfrage vom', created && formatDate(created)],
      ]),
    },
    l
      ? {
          title: 'Labor',
          rows: rows([
            ['Labor', l.name],
            ['Ansprechpartner', l.labmeta?.contact_person],
            ['Telefon', l.labmeta?.tel],
            ['E-Mail', l.user?.email],
            ['Adresse', address(l.labmeta?.street, l.labmeta?.zip, l.labmeta?.city)],
          ]),
        }
      : { title: 'Labor', empty: 'Noch keinem Labor zugeordnet.' },
    { title: 'Termine', list: dateItems(c.dates, (d) => d.phase_label, callback), empty: 'Noch kein Termin.' },
    {
      title: 'Fragen',
      answers: true,
      rows: CONTACT_QUESTIONS.map((q): [string, string] => [q.label, answerLabel(m?.[q.key])]),
      after: <FreeText label="Warum Zahnersatz?" text={m?.insurance} />,
    },
    { title: 'Aufgaben', wide: true, list: taskItems(c.tasks), empty: 'Keine Aufgaben.' },
    { title: 'Notizen', wide: true, list: noteItems(c.notes), empty: 'Keine Notizen.' },
  ];
  if (isStaff)
    blocks.push({
      title: 'Intern',
      rows: rows([
        ['Padento-Schleife', c.queued ? 'Ja' : 'Nein'],
        ['Zurückgeleitet', c.movedback ? `${c.movedback}×` : 'Nie'],
        ['Bestätigt von', c.confirmed ? (c.confirmer?.name ?? 'Patient selbst') : null],
        ['Kam über', m?.ref],
        ['Erste Quelle', m?.orig_ref !== m?.ref && m?.orig_ref],
        ['Seite', m?.orig_page],
      ]),
    });

  const status = [!c.confirmed && 'noch nicht bestätigt', !!c.archived && 'archiviert'].filter(Boolean).join(', ');
  return (
    <PrintSheet
      kind="Kontaktblatt"
      title={[m?.salutation, m?.name?.trim() || 'Ohne Namen'].filter(Boolean).join(' ')}
      subtitle={`Stufe: ${phaseLabel(c.phase)}${status ? ` · ${status}` : ''}`}
      blocks={blocks}
    />
  );
}

/** Praxisblatt für das Zahnarzt-CRM. */
export function DentistPrint({
  d,
  isStaff,
  canSeeEmail,
  showCallback,
  showDocuments,
}: {
  d: DentistDetail;
  isStaff: boolean;
  canSeeEmail: boolean;
  showCallback: boolean;
  showDocuments: boolean;
}) {
  const m = d.dentistmeta;
  const created = parseDate(d.created_at);
  const birthday = parseDate(realBirthday(m.birthday));
  const callback = useCallbackText(d.id, showCallback, 'dentist');
  const person = [m.salutation, m.name].filter(Boolean).join(' ');
  const confirmed = Number(d.confirmed) === 1;
  const archived = Number(d.archived) === 1;

  const blocks: PrintBlock[] = [
    {
      title: 'Praxis',
      rows: rows([
        ['Zahnarzt', m.praxisname ? person : null],
        ['Telefon', m.tel],
        ['Mobil', m.mobile],
        ['E-Mail', canSeeEmail && m.email],
        ['Website', m.website],
        ['Adresse', address(m.street, m.zip, m.city)],
        ['Geburtstag', birthday && formatDate(birthday)],
        ['Angelegt am', created && formatDate(created)],
        ['Labor', isStaff && d.lab?.name],
      ]),
    },
    {
      title: 'Fragen',
      answers: true,
      rows: DENTIST_QUESTIONS.map((q): [string, string] => [q.label, answerLabel(m[q.key])]),
      after: <FreeText label="Bemerkung" text={m.insurance} />,
    },
    { title: 'Termine', list: dateItems(d.dates, (x) => (x.phase ? dentistPhaseLabel(x.phase) : null), callback), empty: 'Noch kein Termin.' },
    { title: 'Aufgaben', wide: true, list: taskItems(d.tasks), empty: 'Keine Aufgaben.' },
    { title: 'Notizen', wide: true, list: noteItems(d.notes), empty: 'Keine Notizen.' },
  ];
  if (showDocuments) blocks.splice(3, 0, { title: 'Dokumente', list: d.attachments.map((a) => a.path.split('/').pop()), empty: 'Keine Dokumente.' });

  const status = [!confirmed && 'noch nicht bestätigt', archived && 'archiviert'].filter(Boolean).join(', ');
  return (
    <PrintSheet
      kind="Praxisblatt"
      title={m.praxisname?.trim() || m.name?.trim() || 'Ohne Namen'}
      subtitle={`Stufe: ${dentistPhaseLabel(d.phase)}${status ? ` · ${status}` : ''}`}
      blocks={blocks}
    />
  );
}
