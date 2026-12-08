import { Send } from 'lucide-react';
import type { ContactDetail } from '@/api/types';
import { Button } from '@/components/ui/button';
import { MEMBERSHIP_LABEL } from '@/lib/access';
import { Fact, Section } from './section';

/** Zugeordnetes Labor. Weiterleiten dürfen Admin und Telefonservice. */
export function LabSection({ c, onRefer, bare }: { c: ContactDetail; onRefer?: () => void; bare?: boolean }) {
  const l = c.lab;
  const meta = l?.labmeta;
  return (
    <Section
      title="Labor"
      bare={bare}
      action={
        onRefer && (
          <Button variant="ghost" size="sm" onClick={onRefer}>
            <Send /> Weiterleiten
          </Button>
        )
      }
    >
      {l ? (
        <dl>
          <Fact label="Labor">
            {l.name}
            {l.membership !== undefined && MEMBERSHIP_LABEL[l.membership] && (
              <span className="text-muted-foreground"> · {MEMBERSHIP_LABEL[l.membership]}</span>
            )}
          </Fact>
          {meta?.contact_person && <Fact label="Ansprechpartner">{meta.contact_person}</Fact>}
          {meta?.tel && (
            <Fact label="Telefon">
              <a className="num hover:text-primary-dark hover:underline" href={`tel:${meta.tel.replace(/[^\d+]/g, '')}`}>{meta.tel}</a>
            </Fact>
          )}
          {l.user?.email && (
            <Fact label="E-Mail">
              <a className="hover:text-primary-dark hover:underline" href={`mailto:${l.user.email}`}>{l.user.email}</a>
            </Fact>
          )}
          {(meta?.street || meta?.city) && (
            <Fact label="Adresse">{[meta?.street, [meta?.zip, meta?.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</Fact>
          )}
        </dl>
      ) : (
        <p className="text-muted-foreground">Noch keinem Labor zugeordnet.</p>
      )}
    </Section>
  );
}

/** Interne Angaben für Admin und Telefonservice. */
export function InternalSection({ c, bare }: { c: ContactDetail; bare?: boolean }) {
  const m = c.patientmeta;
  return (
    <Section title="Intern" bare={bare}>
      <dl>
        <Fact label="Padento-Schleife">{c.queued ? 'Ja' : 'Nein'}</Fact>
        <Fact label="Zurückgeleitet">{c.movedback ? `${c.movedback}×` : 'Nie'}</Fact>
        <Fact label="Archiviert">{c.archived ? 'Ja' : 'Nein'}</Fact>
        {c.confirmed ? <Fact label="Bestätigt von">{c.confirmer?.name ?? 'Patient selbst'}</Fact> : null}
        {m?.ref && <Fact label="Kam über">{m.ref}</Fact>}
        {m?.orig_ref && m.orig_ref !== m.ref && <Fact label="Erste Quelle">{m.orig_ref}</Fact>}
        {m?.orig_page && <Fact label="Seite">{m.orig_page}</Fact>}
      </dl>
    </Section>
  );
}

export function PreferredTime({ c }: { c: ContactDetail }) {
  const parts = [
    c.workday_from && c.workday_till && `werktags ${c.workday_from}–${c.workday_till} Uhr`,
    c.weekend_from && c.weekend_till && `samstags ${c.weekend_from}–${c.weekend_till} Uhr`,
  ].filter(Boolean);
  if (!parts.length) return null;
  return <p className="mt-1 text-muted-foreground">Am besten erreichbar {parts.join(', ')}</p>;
}
