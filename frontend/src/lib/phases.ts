// patients.phase: 1–5 ist der Zahnfarbring (geordnete Skala), 6 liegt abgesetzt daneben.
export type PhaseId = 1 | 2 | 3 | 4 | 5 | 6;

export const PHASES: { id: PhaseId; label: string; short: string }[] = [
  { id: 1, label: 'Neu', short: 'Neu' },
  { id: 2, label: 'Kontaktaufnahme', short: 'Kontakt' },
  { id: 3, label: 'Labor-Termin vereinbart', short: 'Termin' },
  { id: 4, label: 'In Betreuung', short: 'Betreuung' },
  { id: 5, label: 'Auftrag erhalten', short: 'Auftrag' },
  { id: 6, label: 'Kein Interesse', short: 'Kein Interesse' },
];

export const RING = PHASES.filter((p) => p.id !== 6);
export const NO_INTEREST = PHASES[5];

/** Zahnarzt-CRM: eigene Skala (dentist_phases im Bestand), 6 = bester Kunde. */
export const DENTIST_PHASES = ['Fremd', 'Vertrauen', 'Beziehung', 'Testkunde', 'B-Kunde', 'A-Kunde'] as const;
export const dentistPhaseLabel = (id: number) => DENTIST_PHASES[id - 1] ?? `Stufe ${id}`;

export const phaseLabel = (id: number) => PHASES.find((p) => p.id === id)?.label ?? `Phase ${id}`;

/** Grund je Stufe (Reiter, Swatches). */
export const phaseBg: Record<PhaseId, string> = {
  1: 'bg-phase-1',
  2: 'bg-phase-2',
  3: 'bg-phase-3',
  4: 'bg-phase-4',
  5: 'bg-gradient-to-b from-primary-hi to-primary',
  6: 'bg-phase-off',
};

/** Grund + Textfarbe mit ≥4.5:1 Kontrast (siehe Brand Kit). */
export const phaseSwatch: Record<PhaseId, string> = {
  1: `${phaseBg[1]} text-phase-foreground`,
  2: `${phaseBg[2]} text-phase-foreground`,
  3: `${phaseBg[3]} text-phase-foreground`,
  4: `${phaseBg[4]} text-phase-foreground`,
  5: `${phaseBg[5]} text-primary-foreground`,
  6: `${phaseBg[6]} text-muted-foreground`,
};
