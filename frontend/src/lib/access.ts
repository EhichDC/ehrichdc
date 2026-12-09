import type { CurrentUser, UserLab } from '@/api/types';

/**
 * Rollen und Labor-Mitgliedschaft aus whoami. Die Regeln bilden
 * resources/views/common/admin-sidebar.blade.php nach, inklusive Eigenheiten
 * (z.B. sieht ein Labor mit Mitgliedschaft 6 Kontakte nur als Mitglied, nicht als Inhaber).
 */
export interface Access {
  roles: ReadonlySet<string>;
  isAdmin: boolean;
  isLab: boolean;
  isCrmUser: boolean;
  isDentistCrm: boolean;
  /** Eigenes Labor (`lab`), sonst erstes Labor als Mitglied (`labs`). */
  lab: UserLab | null;
  ownsLab: boolean;
  membership: number | null;
}

export function accessFor(me: CurrentUser): Access {
  const roles = new Set(me.roles.map((r) => r.name));
  const owned = me.lab?.[0] ?? null;
  const lab = owned ?? me.labs?.[0] ?? null;
  return {
    roles,
    isAdmin: roles.has('admin'),
    isLab: roles.has('lab'),
    isCrmUser: roles.has('crm-user'),
    isDentistCrm: roles.has('dentist-crm-user'),
    lab,
    ownsLab: !!owned,
    membership: lab?.membership ?? null,
  };
}

export const MEMBERSHIP_LABEL: Record<number, string> = {
  0: 'Standardlabor',
  1: 'Kontaktverwaltung',
  2: 'Mehr Budget',
  4: 'Kontaktverwaltung und mehr Budget',
  5: 'Zahnarzt-Labor',
  6: 'EDC-Kunde',
};

export function roleLabel(a: Access): string {
  if (a.isAdmin) return 'Administration';
  if (a.lab) return a.lab.name;
  if (a.isCrmUser) return 'CRM';
  return 'Padento';
}

export type NavGroup = 'arbeit' | 'auswertung' | 'labor' | 'verwaltung' | 'hilfe';

export const NAV_GROUP_LABEL: Record<NavGroup, string> = {
  arbeit: 'Arbeit',
  auswertung: 'Auswertung',
  labor: 'Mein Labor',
  verwaltung: 'Verwaltung',
  hilfe: 'Hilfe & Material',
};

export type NavId =
  | 'overview' | 'contacts' | 'dates' | 'dentists' | 'dentistDates' | 'labs'
  | 'stats' | 'dentistStats'
  | 'labProfile' | 'labPublic' | 'labSettings' | 'labUsers'
  | 'users' | 'mails' | 'settings' | 'logs' | 'zip' | 'todo' | 'links' | 'tools' | 'map'
  | 'guide' | 'checklist' | 'dateGuide' | 'phoneService' | 'mailTemplates' | 'downloads' | 'partner' | 'docs' | 'behindScenes' | 'avv';

export interface NavItem {
  id: NavId;
  label: string;
  group: NavGroup;
  /** Route im neuen Frontend (relativ zu /neu). */
  to?: string;
  /** Seite im bisherigen CRM oder externe Datei. */
  href?: string;
  /** Öffnet in neuem Tab (Dateien, öffentliche Seiten, externe Dienste). */
  newTab?: boolean;
}

/**
 * Bereiche, die schon im neuen Frontend gebaut sind. Alles andere verlinkt ins
 * bisherige CRM. Mit jedem fertigen Bereich wandert ein Eintrag hierher.
 */
export const BUILT: Partial<Record<NavId, string>> = {
  overview: '/uebersicht',
  contacts: '/kontakte',
  dates: '/termine',
  stats: '/statistik',
  guide: '/guide',
  downloads: '/downloads-material',
  partner: '/partner',
  links: '/links',
  todo: '/todo-vorlagen',
  zip: '/postleitzahlen',
  tools: '/tools',
  labs: '/labore',
  labProfile: '/profil',
  labSettings: '/termin-einstellungen',
  labUsers: '/laborbenutzer',
  dentists: '/zahnaerzte',
  dentistDates: '/zahnarzt-termine',
  dentistStats: '/zahnarzt-statistik',
  users: '/nutzer',
  mails: '/email-vorlagen',
  settings: '/einstellungen',
  logs: '/protokoll',
  map: '/karte',
};

function catalog(a: Access): Record<NavId, Omit<NavItem, 'id'>> {
  const labId = a.lab?.id ?? '';
  return {
    overview: { label: 'Übersicht', group: 'arbeit', href: '/app/dashboard/' },
    contacts: { label: 'Kontakte', group: 'arbeit', href: '/app/kontakte/' },
    dates: { label: 'Termine', group: 'arbeit', href: '/app/meine-termine' },
    dentists: { label: 'Zahnärzte', group: 'arbeit', href: '/app/dentists/' },
    dentistDates: { label: 'Zahnarzt-Termine', group: 'arbeit', href: '/app/zahnartze-termine' },
    labs: { label: 'Labore', group: 'arbeit', href: '/app/labore/' },
    stats: { label: 'Statistiken', group: 'auswertung', href: '/app/stats/' },
    dentistStats: { label: 'Zahnarzt-Statistik', group: 'auswertung', href: '/app/dentiststats/' },
    labProfile: { label: 'Profil bearbeiten', group: 'labor', href: `/app/labore/${labId}` },
    labPublic: { label: 'Profil online ansehen', group: 'labor', href: `/labor/${a.lab?.slug ?? ''}`, newTab: true },
    labSettings: { label: 'Termin-Einstellungen', group: 'labor', href: '/app/labsettings/' },
    labUsers: { label: 'Laborbenutzer', group: 'labor', href: '/app/lab-users' },
    users: { label: 'Nutzer', group: 'verwaltung', href: '/app/settings/users/' },
    mails: { label: 'E-Mail-Vorlagen', group: 'verwaltung', href: '/app/settings/mails/' },
    settings: { label: 'Einstellungen', group: 'verwaltung', href: '/app/settings/' },
    logs: { label: 'Protokoll', group: 'verwaltung', href: '/neu/protokoll' },
    zip: { label: 'Postleitzahlen', group: 'verwaltung', href: '/app/countries' },
    todo: { label: 'ToDo-Vorlagen', group: 'verwaltung', href: '/app/todo' },
    links: { label: 'Links', group: 'verwaltung', href: '/app/links' },
    tools: { label: 'Tools', group: 'verwaltung', href: '/app/tools/' },
    map: { label: 'Padento-Karte', group: 'verwaltung', href: '/dashboard/karte', newTab: true },
    guide: { label: 'Padento Guide', group: 'hilfe', href: '/app/guides/' },
    checklist: { label: 'Checkliste Gespräche', group: 'hilfe', href: '/downloads/padento_checkliste_gespraeche', newTab: true },
    dateGuide: { label: 'Termine machen', group: 'hilfe', href: '/downloads/padento_termine_machen', newTab: true },
    phoneService: { label: 'Telefonservice', group: 'hilfe', href: '/downloads/padento_wie_funktioniert_der_telefonservice', newTab: true },
    mailTemplates: { label: 'Mailvorlagen', group: 'hilfe', href: '/downloads/mail_vorlagen', newTab: true },
    downloads: { label: 'Downloads', group: 'hilfe', href: '/app/downloads/' },
    partner: { label: 'Partner', group: 'hilfe', href: '/app/partner/' },
    docs: {
      label: 'Dokumentation',
      group: 'hilfe',
      href: 'https://docs.google.com/document/d/15ecuSntYzdBYpVt6pVrwcCKIIKBxAs7E6PEpTFJV2HY/edit',
      newTab: true,
    },
    behindScenes: { label: 'Upgrade Zahnärzte', group: 'hilfe', href: 'http://www.rainerehrich.de/crm-hinter-den-kulissen', newTab: true },
    avv: { label: 'AVV', group: 'hilfe', href: '/downloads/AVV-EDC-CRM.pdf', newTab: true },
  };
}

const ORDER = Object.keys(catalog({ lab: null } as Access)) as NavId[];

/** Menüeinträge für einen Nutzer, in fester Reihenfolge, ohne Dubletten. */
export function navFor(a: Access): NavItem[] {
  const ids = new Set<NavId>();
  const add = (...x: NavId[]) => x.forEach((i) => ids.add(i));
  const m = a.membership;
  const inM = (...xs: number[]) => m !== null && xs.includes(m);

  if (a.isAdmin) {
    add('overview', 'contacts', 'dentists', 'labs', 'dentistStats', 'users', 'mails', 'settings', 'logs', 'zip', 'todo', 'links', 'docs', 'tools', 'map', 'avv');
  }
  if (a.roles.has('user')) {
    add('overview', 'contacts', 'labs');
    if (!a.isLab) add('avv');
  }
  if (a.isLab && a.lab) {
    if (inM(0, 1, 2, 3, 4, 6)) {
      add('overview');
      if (!a.ownsLab || m !== 6) add('contacts', 'dates');
    }
    // Alt-Logik `!membership == 5` ist nur bei Mitgliedschaft 0 wahr.
    if (!a.isDentistCrm && m === 0) add('behindScenes');
    if (inM(5, 6)) {
      add('dentists', 'labProfile');
      if (m === 5) add('dentistStats', 'labSettings', 'labPublic');
      if (a.ownsLab || m === 6) add('dentistDates');
      if (a.ownsLab) add('labUsers');
    }
    if (inM(0, 1, 2, 3, 4)) {
      add('labPublic', 'labProfile');
      if (inM(0, 1, 4)) add('labSettings', 'stats');
    }
    if (a.ownsLab && !inM(5, 6)) add('guide', 'checklist', 'dateGuide', 'phoneService', 'mailTemplates');
    if (m !== 6) add('downloads', 'partner');
    add('avv');
  }
  if (a.isDentistCrm && inM(0, 1)) {
    add('dentists', 'dentistStats', 'dentistDates', 'labUsers');
    if (!a.isLab) add('avv');
  }

  const cat = catalog(a);
  return ORDER.filter((id) => ids.has(id)).map((id) => {
    const built = BUILT[id];
    return built ? { id, ...cat[id], to: built, href: undefined, newTab: false } : { id, ...cat[id] };
  });
}
