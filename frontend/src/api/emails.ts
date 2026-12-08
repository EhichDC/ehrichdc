import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, get, post } from './client';

/** Vorlage aus `emails`. Der Mailer sucht sie über `name`, deshalb ist der Name nicht änderbar. */
export interface EmailTemplate {
  id: number;
  name: string;
  /** Beginnt meist mit der Zielgruppe in Klammern, z. B. `[Kontakt] …`. */
  short_description: string;
  description: string;
  subject: string | null;
  body: string;
  footer: string;
  sort: number | null;
}

export type EmailDraft = Pick<EmailTemplate, 'subject' | 'body' | 'footer' | 'short_description' | 'description'>;

const KEY = ['email-templates'];

export function useEmailTemplates() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const r = await get<EmailTemplate[] | { status: string }>('/api/settings/email');
      if (!Array.isArray(r)) throw new ApiError(403, 'Keine Berechtigung.');
      return r;
    },
  });
}

export function useEmailTemplateActions() {
  const qc = useQueryClient();
  return {
    save: useMutation({
      mutationFn: ({ id, draft }: { id: number; draft: EmailDraft }) => post(`/api/settings/email/${id}`, { ...draft, subject: draft.subject ?? '' }),
      onSuccess: (_r, { id, draft }) => qc.setQueryData<EmailTemplate[]>(KEY, (rows) => rows?.map((t) => (t.id === id ? { ...t, ...draft } : t))),
    }),
    /** Schickt den aktuellen (auch ungespeicherten) Stand an die eigene Adresse. */
    sendTest: useMutation({
      mutationFn: async ({ id, draft }: { id: number; draft: EmailDraft }) => {
        const r = await post<{ status: string; to?: string }>(`/api/send/test-mail/${id}`, { mail: draft });
        if (r?.status !== 'sent') throw new ApiError(403, 'Keine Berechtigung.');
        return r.to ?? '';
      },
    }),
  };
}

/** Platzhalter, die der Mailer ersetzt (app/Padento/Helper.php, Cron-Mails). */
export const MAIL_PLACEHOLDERS: { key: string; label: string; sample: string }[] = [
  { key: '[begrüßung]', label: 'Sehr geehrte Frau / Sehr geehrter Herr', sample: 'Sehr geehrte Frau' },
  { key: '[anrede]', label: 'Anrede des Kontakts', sample: 'Frau' },
  { key: '[name]', label: 'Name des Kontakts', sample: 'Muster' },
  { key: '[termin]', label: 'Termin mit Datum und Uhrzeit', sample: '14.01.2027 um 10:30 Uhr' },
  { key: '[laborname]', label: 'Name des Labors, verlinkt', sample: '<a href="#">Dentallabor Muster</a>' },
  { key: '[laborort]', label: 'Ort des Labors', sample: 'Dortmund' },
  { key: '[labortel]', label: 'Telefon des Labors', sample: '<a href="#">0231 123456</a>' },
  { key: '[ansprechpartner]', label: 'Ansprechpartner im Labor', sample: 'Frank Lorenz' },
  { key: '[kontaktdaten]', label: 'Adresse und E-Mail des Labors', sample: 'Dentallabor Muster<br>Laborweg 2<br>44135 Dortmund<br><a href="#">info@beispiel.de</a>' },
  { key: '[kontakttel]', label: 'Telefon des Kontakts', sample: '0231 987654' },
  { key: '[kontaktmobil]', label: 'Handy des Kontakts', sample: '0170 5551234' },
  { key: '[padentotel]', label: 'Telefon Padento', sample: '<a href="#">05141 9780976</a>' },
  { key: '[padentomobil]', label: 'Handy Padento', sample: '<a href="#">05141 9780976</a>' },
  { key: '[padentoblog]', label: 'Adresse des Padento-Blogs', sample: 'http://padento.de/wissen' },
  { key: '[bestätigungslink]', label: 'Button „Meine Anfrage bestätigen“', sample: button('Meine Anfrage bestätigen') },
  { key: '[laborlink]', label: 'Button „Mein Dentallabor ansehen“', sample: button('Mein Dentallabor ansehen') },
  { key: '[uploadlink]', label: 'Button „Dokumente hochladen“', sample: button('Dokumente hochladen') },
  { key: '[padentobackendlink]', label: 'Button „Ein neuer Kontakt wartet auf Sie“', sample: button('Ein neuer Kontakt wartet auf Sie') },
  { key: '[kontaktlink]', label: 'Button zum Kontakt im CRM', sample: button('Kontakt') },
  { key: '[kontaktdeletelink]', label: 'Button „Ja, ich möchte meine Daten löschen“', sample: button('Ja, ich möchte meine Daten löschen') },
  { key: '[dsgvoacceptlink]', label: 'Button „Meine Daten nicht löschen“', sample: button('Meine Daten nicht löschen') },
  { key: '[patients]', label: 'Liste unbestätigter Kontakte (Labor-Mail)', sample: '<ul><li>Frau Muster, Dortmund</li></ul>' },
  { key: '[dates]', label: 'Liste der Termine (Erinnerung)', sample: '<ul><li>14.01.2027, 10:30 Uhr</li></ul>' },
  { key: '[grün]', label: 'Beginn grüner, fetter Text', sample: '<strong style="color:#56A930">' },
  { key: '[/grün]', label: 'Ende grüner Text', sample: '</strong>' },
];

function button(label: string) {
  return `<a href="#" style="display:inline-block;margin:8px 0;padding:10px 18px;border-radius:6px;background:#56A930;color:#fff;font-weight:bold;text-decoration:none">${label}</a>`;
}

/** Vorschau: Platzhalter durch Beispielwerte ersetzen. */
export function fillPlaceholders(html: string): string {
  return MAIL_PLACEHOLDERS.reduce((s, p) => s.split(p.key).join(p.sample), html);
}

export type MailAudience = 'Kontakt' | 'Labor' | 'Zahnarzt-Labor' | 'Weitere';

/** Zielgruppe aus dem Präfix der Kurzbeschreibung und die Beschreibung ohne Präfix. */
export function parseShortDescription(s: string): { audience: MailAudience; text: string } {
  const m = s.trim().match(/^\[([^\]]+)\]\s*(.*)$/s);
  const tag = m?.[1]?.trim();
  const audience: MailAudience = tag === 'Kontakt' || tag === 'Labor' || tag === 'Zahnarzt-Labor' ? tag : 'Weitere';
  return { audience, text: (m ? m[2]! : s).replace(/\s+([.,])/g, '$1').trim() };
}
