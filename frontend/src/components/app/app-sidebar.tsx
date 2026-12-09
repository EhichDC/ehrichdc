import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import {
  ArrowUpRight, BookOpen, CalendarCheck, CalendarClock, CalendarDays, ChartColumn, ChartSpline, Clapperboard,
  ClipboardCheck, Download, FileText, FlaskConical, Globe, Handshake, History, LayoutDashboard, Link2, ListTodo, LogOut,
  Mail, MailOpen, Map, MapPinned, Moon, PanelLeftClose, PanelLeftOpen, Phone, ScrollText, Settings, Settings2,
  Search, Stethoscope, Store, Sun, UserCog, Users, UsersRound, Wrench, type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { Kbd } from '@/components/ui/button';
import { useTheme } from '@/lib/theme';
import { Logo } from '@/components/edc/logo';
import { NAV_GROUP_LABEL, type NavGroup, type NavId, type NavItem } from '@/lib/access';

export const NAV_ICON: Record<NavId, LucideIcon> = {
  overview: LayoutDashboard, contacts: Users, dates: CalendarDays, dentists: Stethoscope, dentistDates: CalendarClock,
  labs: FlaskConical, stats: ChartColumn, dentistStats: ChartSpline, labProfile: Store, labPublic: Globe,
  labSettings: Settings2, labUsers: UsersRound, users: UserCog, mails: Mail, settings: Settings, logs: History, zip: MapPinned,
  todo: ListTodo, links: Link2, tools: Wrench, map: Map, guide: BookOpen, checklist: ClipboardCheck,
  dateGuide: CalendarCheck, phoneService: Phone, mailTemplates: MailOpen, downloads: Download, partner: Handshake,
  docs: FileText, behindScenes: Clapperboard, avv: ScrollText,
};

const GROUPS: NavGroup[] = ['arbeit', 'auswertung', 'labor', 'verwaltung', 'hilfe'];
const STORE_KEY = 'edc-nav-collapsed';
const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Strg+';

const row =
  'group/item flex h-8 items-center gap-2.5 rounded-[10px] px-2 text-sm text-foreground/75 outline-none transition-[color,background-color,box-shadow] hover:bg-foreground/[0.045] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&>svg:first-child]:size-4 [&>svg:first-child]:shrink-0 [&>svg:first-child]:text-muted-foreground';
// Aktiv über aria-current (setzt NavLink selbst): className bleibt ein String. Eine className-Funktion würde der
// Tooltip-Slot (asChild) beim Zusammenführen zu Text machen, die Zeile verlöre im eingeklappten Zustand alle Klassen.
const active =
  'aria-[current=page]:bg-[var(--plate-hi)] aria-[current=page]:text-foreground aria-[current=page]:font-medium aria-[current=page]:shadow-[inset_0_1px_0_var(--rim-hi),0_1px_2px_rgb(var(--shadow-tint)/0.06),0_6px_14px_-8px_rgb(var(--shadow-tint)/0.32)] aria-[current=page]:[&>svg:first-child]:text-[var(--area)]';

function Entry({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = NAV_ICON[item.id];
  const leaves = !item.to;
  const hint = item.newTab ? 'öffnet in neuem Tab' : 'im bisherigen CRM';
  const body = (
    <>
      <Icon strokeWidth={1.75} />
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {leaves && <ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-60" aria-hidden />}
        </>
      )}
      {(collapsed || leaves) && <span className="sr-only">{collapsed ? item.label : ''}{leaves ? ` (${hint})` : ''}</span>}
    </>
  );
  const link = item.to ? (
    <NavLink to={item.to} className={cn(row, active, collapsed && 'justify-center px-0')}>
      {body}
    </NavLink>
  ) : (
    <a
      href={item.href}
      className={cn(row, collapsed && 'justify-center px-0')}
      {...(item.newTab ? { target: '_blank', rel: 'noopener' } : {})}
    >
      {body}
    </a>
  );
  if (!collapsed && !leaves) return link;
  return <Tooltip content={collapsed ? `${item.label}${leaves ? ` · ${hint}` : ''}` : hint}>{link}</Tooltip>;
}

export function AppSidebar({
  items,
  userName,
  userContext,
  onLogout,
  onSearch,
  defaultCollapsed,
}: {
  items: NavItem[];
  userName: string;
  userContext: string;
  onLogout: () => void;
  /** Öffnet die Befehlspalette (⌘K). */
  onSearch?: () => void;
  /** Startzustand erzwingen (Storybook); sonst gespeicherte Wahl bzw. Fensterbreite. */
  defaultCollapsed?: boolean;
}) {
  const { theme, toggle } = useTheme();
  const [collapsed, setCollapsed] = useState(() => {
    if (defaultCollapsed !== undefined) return defaultCollapsed;
    const saved = localStorage.getItem(STORE_KEY);
    return saved ? saved === '1' : window.innerWidth < 1280;
  });
  useEffect(() => localStorage.setItem(STORE_KEY, collapsed ? '1' : '0'), [collapsed]);

  const home = items.find((i) => i.to);
  const logo = <Logo className="h-7 w-10 bg-[var(--logo-violet)] dark:bg-white" position={collapsed ? 'center' : 'left'} />;

  const iconBtn =
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.045] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4';

  return (
    <nav
      aria-label="Hauptnavigation"
      className={cn(
        // Schwebende Glasplatte mit Abstand zum Fensterrand, ohne Kante zum Inhalt
        'glass relative z-10 m-2 mr-0 flex shrink-0 flex-col rounded-[18px] text-foreground shadow-float transition-[width] duration-200',
        collapsed ? 'w-[64px]' : 'w-[240px]',
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center' : 'px-5')}>
        {home?.to ? (
          // Startseite wie in App.tsx: erster Eintrag mit eigener Route (meist die Übersicht)
          <Link
            to={home.to}
            aria-label={`EDC – zur ${home.label}`}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {logo}
          </Link>
        ) : (
          logo
        )}
      </div>

      {onSearch && (
        <div className={cn('shrink-0 px-3 pb-1', collapsed && 'flex justify-center')}>
          {collapsed ? (
            <Tooltip content={`Suchen · ${MOD}K`} side="right">
              <button type="button" onClick={onSearch} className={iconBtn}>
                <Search strokeWidth={1.75} />
                <span className="sr-only">Suchen</span>
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={onSearch}
              className="glass-field flex h-8 w-full cursor-pointer items-center gap-2 rounded-[10px] pl-2.5 pr-1.5 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Search className="size-4" strokeWidth={1.75} />
              <span className="flex-1 text-left">Suchen</span>
              <Kbd>{MOD}K</Kbd>
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin]">
        {GROUPS.map((g) => {
          const list = items.filter((i) => i.group === g);
          if (!list.length) return null;
          return (
            <div key={g} className="mt-3 first:mt-1">
              {collapsed ? (
                <div className="h-2 first:hidden" aria-hidden />
              ) : (
                <div className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">{NAV_GROUP_LABEL[g]}</div>
              )}
              <ul className="flex flex-col gap-0.5" aria-label={NAV_GROUP_LABEL[g]}>
                {list.map((item) => (
                  <li key={item.id}>
                    <Entry item={item} collapsed={collapsed} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {!collapsed && (
        <div className="shrink-0 px-4 pt-3">
          <div className="truncate text-sm font-medium">{userName}</div>
          <div className="truncate text-xs text-muted-foreground">{userContext}</div>
        </div>
      )}
      <div className={cn('flex shrink-0 gap-1 px-3 pb-3', collapsed ? 'flex-col items-center pt-3' : 'pt-1.5')}>
        <Tooltip content={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'} side={collapsed ? 'right' : 'top'}>
          <button type="button" onClick={toggle} className={iconBtn}>
            {theme === 'dark' ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
            <span className="sr-only">{theme === 'dark' ? 'Helles Design' : 'Dunkles Design'}</span>
          </button>
        </Tooltip>
        <Tooltip content={collapsed ? 'Menü ausklappen' : 'Menü einklappen'} side={collapsed ? 'right' : 'top'}>
          <button type="button" onClick={() => setCollapsed((c) => !c)} className={iconBtn} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen strokeWidth={1.75} /> : <PanelLeftClose strokeWidth={1.75} />}
            <span className="sr-only">{collapsed ? 'Menü ausklappen' : 'Menü einklappen'}</span>
          </button>
        </Tooltip>
        <Tooltip content="Altes CRM öffnen" side={collapsed ? 'right' : 'top'}>
          <a href="/app/?alt=1" className={iconBtn}>
            <History strokeWidth={1.75} />
            <span className="sr-only">Altes CRM öffnen</span>
          </a>
        </Tooltip>
        <Tooltip content="Abmelden" side={collapsed ? 'right' : 'top'}>
          <button type="button" onClick={onLogout} className={iconBtn}>
            <LogOut strokeWidth={1.75} />
            <span className="sr-only">Abmelden</span>
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}
