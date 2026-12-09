// Erfundene Beispieldaten. Nie echte Patientendaten in Stories oder Screenshots.
import type { Contact, CurrentUser, UserLab } from '@/api/types';

const iso = (daysFromNow: number, h = 10, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(h, m, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

const meta = (name: string, tel: string, zip: string, city: string) => ({
  name,
  tel,
  mobile: null,
  email: `${name.split(' ')[0]!.toLowerCase()}@beispiel.de`,
  zip,
  city,
  street: 'Musterstraße 1',
});

const base = { confirmed: 1, archived: 0, queued: 0, requested_deletation_at: null, accepted_dsgvo_at: null, estimated_deletation_at: null };

export const contacts: Contact[] = [
  { ...base, id: 1, phase: 2, created_at: iso(-3), labDate: null, empDate: iso(-3, 9), patientmeta: meta('Renate Kowalski', '0231 / 44 55 66', '44135', 'Dortmund'), lab: { id: 1, name: 'Dentallabor Muster' } },
  { ...base, id: 2, phase: 2, created_at: iso(-2), labDate: null, empDate: iso(0, 14, 15), patientmeta: meta('Jürgen Albers', '0231 / 98 76 54 32', '44137', 'Dortmund'), lab: { id: 1, name: 'Dentallabor Muster' } },
  { ...base, id: 3, phase: 3, created_at: iso(-6), labDate: iso(3, 10), empDate: null, patientmeta: meta('Mehmet Yıldız', '0234 / 77 88 99', '44787', 'Bochum'), lab: { id: 1, name: 'Dentallabor Muster' } },
  { ...base, id: 4, phase: 1, confirmed: 0, created_at: iso(-1), labDate: null, empDate: null, patientmeta: meta('Sabine Becker', '0201 / 12 34 56', '45127', 'Essen'), lab: null },
  { ...base, id: 5, phase: 5, created_at: iso(-40), labDate: null, empDate: iso(9), patientmeta: meta('Thomas Wagner', '02331 / 45 67 89', '58095', 'Hagen'), lab: { id: 2, name: 'Zahntechnik Beispiel' } },
];

export const counts = { 1: 2328, 2: 859, 3: 289, 4: 144, 5: 39, 6: 653 };

// Erfundene Nutzer je Rolle für Menü-Stories
const role = (name: string, id = 1) => ({ id, name });
const lab = (membership: number): UserLab => ({ id: 7, name: 'Dentallabor Muster', slug: 'dentallabor-muster', membership });

export const users: Record<string, CurrentUser> = {
  Admin: { id: 1, name: 'Petra Engel', email: 'petra@beispiel.de', roles: [role('admin')], lab: [] },
  'Standardlabor (Inhaber)': { id: 2, name: 'Frank Lorenz', email: 'frank@beispiel.de', roles: [role('lab')], lab: [lab(0)] },
  'Labor Kontaktverwaltung (Mitglied)': { id: 3, name: 'Heike Roth', email: 'heike@beispiel.de', roles: [role('lab')], lab: [], labs: [lab(1)] },
  'Zahnarzt-Labor (Inhaber)': { id: 4, name: 'Uwe Brandt', email: 'uwe@beispiel.de', roles: [role('lab')], lab: [lab(5)] },
  'EDC-Kunde (Inhaber)': { id: 5, name: 'Klaus Vogt', email: 'klaus@beispiel.de', roles: [role('lab')], lab: [lab(6)] },
  'Zahnarzt-CRM': { id: 6, name: 'Monika Fuchs', email: 'monika@beispiel.de', roles: [role('lab'), role('dentist-crm-user', 6)], lab: [], labs: [lab(1)] },
  'CRM-Nutzer': { id: 7, name: 'Stefan Kaiser', email: 'stefan@beispiel.de', roles: [role('lab'), role('crm-user', 5)], lab: [], labs: [lab(0)] },
};
