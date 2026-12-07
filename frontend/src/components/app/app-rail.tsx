import { NavLink } from 'react-router';
import { CalendarDays, FlaskConical, LayoutDashboard, LogOut, Moon, Stethoscope, Sun, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';
import { useTheme } from '@/lib/theme';
import { Logo } from '@/components/edc/logo';

// Bereiche, die noch nicht neu gebaut sind, öffnen das bestehende CRM.
const legacy = [
  { href: '/app/dashboard/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/app/labore/', label: 'Labore', icon: FlaskConical },
  { href: '/app/zahnaerzte/', label: 'Zahnärzte', icon: Stethoscope },
  { href: '/app/termine/', label: 'Termine', icon: CalendarDays },
];

const item =
  'grid size-11 place-items-center rounded-md text-white/72 transition-colors hover:bg-white/12 hover:text-white [&_svg]:size-5';

export function AppRail({ onLogout }: { onLogout: () => void }) {
  const { theme, toggle } = useTheme();
  return (
    <nav
      aria-label="Hauptnavigation"
      className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 bg-gradient-to-b from-primary to-primary-dark py-4 shadow-[inset_-1px_0_0_rgba(255,255,255,.08)] dark:from-[#16343d] dark:to-[#0f2229]"
    >
      <Logo className="mb-4 h-8 w-11 bg-white" />
      <Tooltip content="Kontakte">
        <NavLink
          to="/kontakte"
          className={({ isActive }) =>
            cn(item, isActive && 'bg-white/18 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.2)]')
          }
        >
          <Users strokeWidth={1.75} />
          <span className="sr-only">Kontakte</span>
        </NavLink>
      </Tooltip>
      {legacy.map(({ href, label, icon: Icon }) => (
        <Tooltip key={href} content={`${label} (bisheriges CRM)`}>
          <a href={href} className={item}>
            <Icon strokeWidth={1.75} />
            <span className="sr-only">{label}</span>
          </a>
        </Tooltip>
      ))}
      <div className="mt-auto flex flex-col gap-1.5">
        <Tooltip content={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'}>
          <button type="button" onClick={toggle} className={cn(item, 'cursor-pointer')}>
            {theme === 'dark' ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
            <span className="sr-only">Design wechseln</span>
          </button>
        </Tooltip>
        <Tooltip content="Abmelden">
          <button type="button" onClick={onLogout} className={cn(item, 'cursor-pointer')}>
            <LogOut strokeWidth={1.75} />
            <span className="sr-only">Abmelden</span>
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}
