import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import type { EmailTemplate } from '@/api/hooks';
import { EmailTemplatesPage } from '@/pages/email-templates';
import { users } from './fixtures';

const tpl = (id: number, name: string, short: string, subject: string, body: string, footer = '', sort = id * 10): EmailTemplate => ({
  id,
  name,
  short_description: short,
  description: '',
  subject,
  body,
  footer,
  sort,
});

const FOOTER = '<p>Wir freuen uns, Ihnen helfen zu können.</p><p>Sollten Sie noch Fragen haben, erreichen Sie uns unter [padentotel].</p>';
const templates: EmailTemplate[] = [
  tpl(
    2,
    'Kontaktmail1',
    '[Kontakt] Bitte um Bestätigung der Anfrage nach dem Ausfüllen des Formulars',
    'Bitte bestätigen Sie Ihre Anfrage',
    '<p>[begrüßung] [name]</p><p>vielen Dank für Ihr Interesse an einer kostenlosen Beratung in einem Dentallabor in Ihrer Nähe.</p><p>Bitte bestätigen Sie Ihre Anfrage:</p><p>[bestätigungslink]</p>',
    FOOTER,
  ),
  tpl(3, 'Kontaktmail2', '[Kontakt] Laborvorstellung nach Bestätigung', 'Ihr Dentallabor in der Nähe', '<p>[begrüßung] [name]</p><p>Ihr Ansprechpartner ist [ansprechpartner] von [laborname] in [laborort].</p><p>[kontaktdaten]</p><p>[laborlink]</p>', FOOTER),
  tpl(6, 'Terminmail', '[Kontakt] Bestätigung des Beratungstermins', 'Ihr Beratungstermin am [termin]', '<p>[begrüßung] [name]</p><p>wir bestätigen Ihren Termin am <strong>[termin]</strong> bei [laborname].</p>'),
  tpl(5, 'MissedDate', '[Kontakt] Der Kontakt ist nicht zum Termin erschienen', 'Wir haben Sie vermisst', '<p>[begrüßung] [name]</p><p>leider konnten wir Sie am [termin] nicht begrüßen.</p>'),
  tpl(4, 'Labormail1', '[Labor] Neuer bestätigter Kontakt für das Labor', 'Ein neuer Interessent wartet auf Sie', '<p>Hallo [ansprechpartner],</p><p>ein neuer Kontakt hat seine Anfrage bestätigt.</p><p>[padentobackendlink]</p>'),
  tpl(19, 'LastDay', '[Labor] Erinnerung an unbestätigte Kontakte', '[Padento] Unbestätigte Kontakte', '<p>Diese Kontakte warten seit 24 Stunden:</p>[patients]'),
  tpl(22, 'Zahnarzt-Labormail', '[Zahnarzt-Labor] Neuer Termin im Zahnarzt-CRM', 'Du hast einen Termin im Zahnarzt-CRM', '<p>Neuer Termin am [termin].</p>'),
  tpl(23, 'DeleteAccount', 'Bestätigung der Löschung von Daten', 'Bitte bestätigen Sie Ihren Löschantrag', '<p>[begrüßung] [name]</p><p>[kontaktdeletelink]</p>'),
];

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], users.Admin);
    q.setQueryData(['email-templates'], templates);
    return q;
  });
  return (
    <QueryClientProvider client={qc}>
      <Routes>
        <Route path="/email-vorlagen/:id?" element={children} />
      </Routes>
    </QueryClientProvider>
  );
}

const meta = { title: 'Seiten/E-Mail-Vorlagen', parameters: { layout: 'fullscreen', bare: true, route: '/email-vorlagen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Bearbeiten: Story = {
  render: () => (
    <Seeded>
      <EmailTemplatesPage />
    </Seeded>
  ),
};

export const LaborMail: Story = {
  name: 'Labor-Mail',
  parameters: { route: '/email-vorlagen/4' },
  render: () => (
    <Seeded>
      <EmailTemplatesPage />
    </Seeded>
  ),
};
