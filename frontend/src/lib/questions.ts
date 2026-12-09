import type { YesNo } from '@/api/types';

/** Fragen aus dem Erstgespräch mit Patienten. */
export const CONTACT_QUESTIONS = [
  { key: 'has_dentist', label: 'Hat bereits einen Zahnarzt' },
  { key: 'has_fear', label: 'Hat Angst vor der Behandlung' },
  { key: 'has_sdi', label: 'Hat eine Zahnzusatzversicherung' },
  { key: 'is_satisfied', label: 'Ist zufrieden mit dem Zahnarzt' },
  { key: 'has_financing', label: 'Interessiert an Finanzierung' },
  { key: 'has_tacs', label: 'Hat einen Heil- und Kostenplan' },
] as const;

/** Dieselben Spalten wie bei Patienten, im Zahnarzt-CRM aber anders beschriftet. */
export const DENTIST_QUESTIONS = [
  { key: 'has_dentist', label: 'Praxislabor vorhanden' },
  { key: 'has_fear', label: 'Macht Auslandszahnersatz' },
  { key: 'has_sdi', label: 'Ist eine Gemeinschaftspraxis' },
  { key: 'is_satisfied', label: 'Praxis ist im MVZ' },
  { key: 'has_financing', label: 'Mehr als 20 Kilometer entfernt' },
  { key: 'has_tacs', label: 'Scanner vorhanden' },
] as const;

export const ANSWER_OPTIONS = [
  { value: 'yes', label: 'Ja' },
  { value: 'no', label: 'Nein' },
  { value: 'ns', label: 'k.A.' },
] as const;

export const answerLabel = (v: YesNo | null | undefined) => ANSWER_OPTIONS.find((o) => o.value === v)?.label ?? '–';
