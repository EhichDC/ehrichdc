import { useEffect, useState } from 'react';
import { useUpdateContact } from '@/api/hooks';
import type { ContactDetail, PatientMeta, YesNo } from '@/api/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Segmented } from '@/components/ui/segmented';
import { notify } from '@/components/ui/toaster';

const QUESTIONS: { key: keyof PatientMeta; label: string }[] = [
  { key: 'has_dentist', label: 'Hat bereits einen Zahnarzt' },
  { key: 'has_fear', label: 'Hat Angst vor der Behandlung' },
  { key: 'has_sdi', label: 'Hat eine Zahnzusatzversicherung' },
  { key: 'is_satisfied', label: 'Ist zufrieden mit dem Zahnarzt' },
  { key: 'has_financing', label: 'Interessiert an Finanzierung' },
  { key: 'has_tacs', label: 'Hat einen Heil- und Kostenplan' },
];

const OPTIONS = [
  { value: 'yes', label: 'Ja' },
  { value: 'no', label: 'Nein' },
  { value: 'ns', label: 'k.A.' },
] as const;

/** Fragen aus dem Erstgespräch. Jede Antwort speichert sofort. */
export function Questions({ c }: { c: ContactDetail }) {
  const update = useUpdateContact(c);
  const m = c.patientmeta;
  const [why, setWhy] = useState(m?.insurance ?? '');
  useEffect(() => setWhy(m?.insurance ?? ''), [m?.insurance]);

  const save = (patch: Partial<PatientMeta>) =>
    update.mutate({ patientmeta: patch }, { onError: () => notify.error('Antwort nicht gespeichert', 'Bitte erneut versuchen.') });

  return (
    <div className="grid gap-1">
      {QUESTIONS.map((q) => (
        <div key={q.key} className="flex min-h-11 items-center justify-between gap-4 border-b border-[var(--plate-edge)] py-1.5 last-of-type:border-0">
          <span id={`q-${q.key}`}>{q.label}</span>
          <Segmented
            aria-labelledby={`q-${q.key}`}
            options={[...OPTIONS]}
            value={(m?.[q.key] as YesNo) ?? null}
            onChange={(v) => save({ [q.key]: v })}
          />
        </div>
      ))}
      <div className="mt-3">
        <Label htmlFor="why">Warum Zahnersatz gewünscht?</Label>
        <Input
          id="why"
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          onBlur={() => why !== (m?.insurance ?? '') && save({ insurance: why })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          placeholder="z.B. Prothese drückt, Lücke im Frontzahnbereich"
        />
        <p className="mt-1.5 text-[13px] text-muted-foreground">Speichert beim Verlassen des Feldes.</p>
      </div>
    </div>
  );
}
