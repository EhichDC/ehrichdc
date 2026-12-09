import type { Meta, StoryObj } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { SystemSetting } from '@/api/hooks';
import { SystemSettingsPage } from '@/pages/system-settings';
import { users } from './fixtures';

const s = (id: number, name: string, value: string): SystemSetting => ({ id, name, value, description: '' });
const settings: SystemSetting[] = [
  s(1, 'Patientenradius Start', '5'),
  s(2, 'Patientenradius Inkrementierung', '5'),
  s(3, 'Patientenradius Ende', '50'),
  s(4, 'Zeitraum zur überprüfung der Patientenanzahl', '3'),
  s(5, 'Padento Telefonnummer', '0231 1234567'),
  s(6, 'Padento Handynummer', '0170 5551234'),
  s(7, 'Entfernung für ab wann ein Kontakt ein neues Labor bekommen soll', '150'),
  s(9, 'Nach wie vielen Minuten soll ein Kontakt wieder freigegeben werden?', '14'),
  s(17, 'Error Email Address', 'technik@beispiel.de'),
  s(23, 'Upload Attachment Period', '24'),
  s(24, 'No Labs Found Title', 'Wir konnten kein Labor in Ihrer Nähe finden'),
  s(25, 'No Labs Found Body', '<p>Leider gibt es in Ihrer Nähe noch kein Partnerlabor. Wir melden uns, sobald sich das ändert.</p>'),
  s(26, 'Dev Email Address', 'entwicklung@beispiel.de'),
  s(27, 'Padento Formular Überschrift', '<p>Tragen Sie jetzt Ihre Daten ein und sichern Sie sich <strong>Ihre kostenfreie Beratung</strong>.</p>'),
  s(28, 'Padento Formular Hinweis unterhalb Formularfelder', '<p><small>Die Beratung ist kostenfrei und unverbindlich.</small></p>'),
  s(29, 'Padento Formular DSGVO Text', 'Mit dem Absenden erkläre ich mich einverstanden, dass meine Daten für die Beratung genutzt werden.'),
  s(30, 'Padento Formular Button Text', 'Ja, ich möchte mich<br>kostenfrei beraten lassen!'),
  s(31, 'Padento Formular Footer Text', '<p><small>Ihre Daten werden verschlüsselt übertragen.</small></p>'),
];

function Seeded({ children }: { children: ReactNode }) {
  const [qc] = useState(() => {
    const q = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } });
    q.setQueryData(['whoami'], users.Admin);
    q.setQueryData(['system-settings'], settings);
    return q;
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const meta = { title: 'Seiten/Einstellungen', parameters: { layout: 'fullscreen', bare: true, route: '/einstellungen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Standard: Story = {
  render: () => (
    <Seeded>
      <SystemSettingsPage />
    </Seeded>
  ),
};
