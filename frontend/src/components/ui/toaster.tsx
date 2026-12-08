import { Toaster as Sonner, toast } from 'sonner';
import { Illustration } from '@/components/edc/illustrations';
import { useTheme } from '@/lib/theme';

/** Kurze Rückmeldungen nach Aktionen. Fehler bleiben stehen, bis man sie schließt. */
export function Toaster() {
  const { theme } = useTheme();
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      // Speicherleisten und Drawer-Footer heben Toasts an (globals.css, glass-dock-bottom / data-dock-bottom)
      offset={{ right: 24, bottom: 24 }}
      closeButton
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            // Hinter dem vordersten Toast (zugeklappter Stapel) bleibt das Schließen-Kreuz verborgen
            'float-glass flex w-[360px] items-start gap-3 rounded-[14px] py-3 pl-4 pr-10 text-sm text-foreground [&_[data-icon]]:mt-0.5 [&_[data-icon]_svg]:size-4 [&[data-front=false][data-expanded=false]_[data-close-button]]:opacity-0',
          title: 'font-medium',
          description: 'mt-0.5 text-muted-foreground',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
          info: '[&_[data-icon]]:text-primary',
          actionButton: 'ml-auto h-7 shrink-0 rounded-[6px] bg-primary px-2.5 text-[13px] font-medium text-primary-foreground',
          closeButton:
            '!absolute !left-auto !right-2 !top-2 grid !size-6 cursor-pointer place-items-center rounded-md text-muted-foreground transition-[background,color,opacity] hover:bg-[var(--control-well-hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3.5',
        },
      }}
    />
  );
}

/** toast.success/info verschwinden nach 4 s, Fehler bleiben stehen. */
export const notify = {
  success: (title: string, description?: string) => toast.success(title, { description }),
  info: (title: string, description?: string) => toast.info(title, { description }),
  error: (title: string, description?: string) => toast.error(title, { description, duration: Infinity }),
  /** Seltene Erfolge (A-Kunde, Auftrag erhalten): Krone mit Glanz und Farblicht, etwas länger sichtbar. */
  celebrate: (title: string, description?: string) =>
    toast.custom(
      () => (
        <div
          role="status"
          // Sonner legt seine Glaskarte (pl-4 pr-10 py-3) schon außen herum: Inhalt füllt sie bis zum Rand
          className="relative isolate -my-3 -ml-4 -mr-10 flex flex-1 items-center gap-3 overflow-hidden rounded-[14px] py-3 pl-2 pr-10 before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(80%_120%_at_0%_50%,color-mix(in_oklab,var(--area)_20%,transparent),transparent_70%)]"
        >
          <Illustration name="success" className="w-20 animate-in zoom-in-75 fade-in-0 duration-500" />
          <div className="min-w-0">
            <p className="font-semibold">{title}</p>
            {description && <p className="mt-0.5 text-muted-foreground">{description}</p>}
          </div>
        </div>
      ),
      { duration: 6000 },
    ),
};

/** Für Radix-Dialoge und Drawer: Ein Klick auf einen Toast (z. B. sein Kreuz) zählt nicht als Klick daneben. */
export function ignoreToastClicks(e: { target: EventTarget | null; preventDefault: () => void }) {
  if (e.target instanceof Element && e.target.closest('[data-sonner-toaster]')) e.preventDefault();
}

export { toast };
