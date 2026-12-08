import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import {
  ArrowUpRight, BookOpen, CalendarCheck, CalendarClock, CalendarDays, ChartColumn, ChartSpline, Clapperboard,
  ClipboardCheck, Download, FileText, FlaskConical, Globe, Handshake, History, LayoutDashboard, Link2, ListTodo, LogOut,
  Mail, MailOpen, Map, MapPinned, Moon, PanelLeftClose, PanelLeftOpen, Phone, ScrollText, Settings, Settings2,
  Search, Stethoscope, Store, Sun, UserCog, Users, UsersRound, Wrench, type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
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
  'group/item flex h-9 items-center gap-3 rounded-md px-2.5 text-[13.5px] font-[450] text-white/78 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 [&>svg:first-child]:size-[18px] [&>svg:first-child]:shrink-0';
const active = 'bg-white/16 text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,.18)]';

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
    <NavLink to={item.to} className={({ isActive }) => cn(row, collapsed && 'justify-center px-0', isActive && active)}>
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

  const iconBtn =
    'grid size-9 shrink-0 cursor-pointer place-items-center rounded-md text-white/72 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 [&_svg]:size-[18px]';

  return (
    <nav
      aria-label="Hauptnavigation"
      className={cn(
        'flex shrink-0 flex-col bg-gradient-to-b from-primary to-primary-dark text-white shadow-[inset_-1px_0_0_rgba(255,255,255,.08)] transition-[width] duration-200 dark:from-[#16343d] dark:to-[#0f2229]',
        collapsed ? 'w-[72px]' : 'w-[248px]',
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center' : 'px-5')}>
        <Logo className="h-8 w-11 bg-white" position={collapsed ? 'center' : 'left'} />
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
              className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-full bg-white/10 pl-3 pr-1.5 text-[13.5px] text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)] outline-none transition-colors hover:bg-white/14 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Search className="size-4" strokeWidth={1.75} />
              <span className="flex-1 text-left">Suchen</span>
              <kbd className="rounded-full bg-white/12 px-2 py-0.5 font-sans text-[11px] font-medium text-white/70">{MOD}K</kbd>
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-color:rgba(255,255,255,.25)_transparent] [scrollbar-width:thin]">
        {GROUPS.map((g) => {
          const list = items.filter((i) => i.group === g);
          if (!list.length) return null;
          return (
            <div key={g} className="mt-3 first:mt-1">
              {collapsed ? (
                <div className="mx-auto my-2 h-px w-6 bg-white/15 first:hidden" aria-hidden />
              ) : (
                <div className="px-2.5 pb-1 pt-2 text-[11.5px] font-medium tracking-[0.02em] text-white/50">{NAV_GROUP_LABEL[g]}</div>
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
        <div className="shrink-0 border-t border-white/10 px-5 pt-3">
          <div className="truncate text-[13px] font-medium">{userName}</div>
          <div className="truncate text-xs text-white/55">{userContext}</div>
        </div>
      )}
      <div className={cn('flex shrink-0 gap-1 px-3 pb-3', collapsed ? 'flex-col items-center border-t border-white/10 pt-3' : 'pt-1.5')}>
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
