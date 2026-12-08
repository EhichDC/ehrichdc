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
      // Über den klebenden Leisten (Speichern, Seitenwahl), damit Toasts keine Buttons verdecken
      offset={{ right: 24, bottom: 76 }}
      closeButton
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'glass shadow-float ring-1 ring-[var(--surface-edge)] inset-shadow-[0_1px_0_var(--rim-hi)] flex w-[360px] items-start gap-3 rounded-[16px] px-4 py-3 text-sm text-foreground [&_[data-icon]]:mt-0.5 [&_[data-icon]_svg]:size-4',
          title: 'font-medium',
          description: 'mt-0.5 text-muted-foreground',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
          actionButton: 'ml-auto h-7 shrink-0 rounded-[6px] bg-primary px-2.5 text-[13px] font-medium text-primary-foreground',
          closeButton: 'frost !absolute !left-auto !right-[-6px] !top-[-6px] !size-5 rounded-full !border-0 text-muted-foreground',
        },
      }}
    />
  );
}

/** toast.success/info verschwinden nach 4 s, Fehler bleiben stehen. */
export const notify = {
  success: (title: string, description?: string) => toast.success(title, { description }),
  info: (title: string, description?: string) => toast(title, { description }),
  error: (title: string, description?: string) => toast.error(title, { description, duration: Infinity }),
  /** Seltene Erfolge (A-Kunde, Auftrag erhalten): Krone mit Glanz und Farblicht, etwas länger sichtbar. */
  celebrate: (title: string, description?: string) =>
    toast.custom(
      () => (
        <div
          role="status"
          // Sonner legt seine Glaskarte (px-4 py-3) schon außen herum: Inhalt füllt sie bis zum Rand
          className="relative isolate -mx-4 -my-3 flex flex-1 items-center gap-3 overflow-hidden rounded-[16px] py-3 pl-2 pr-4 before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(80%_120%_at_0%_50%,color-mix(in_oklab,var(--area)_20%,transparent),transparent_70%)]"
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

export { toast };
