import { Toaster as Sonner, toast } from 'sonner';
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
            'glass shadow-float flex w-[360px] items-start gap-3 rounded-[16px] px-4 py-3 text-sm text-foreground [&_[data-icon]]:mt-0.5 [&_[data-icon]_svg]:size-4',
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
};

export { toast };
