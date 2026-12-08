import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { de } from 'react-day-picker/locale';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Monatskalender (react-day-picker), deutsch, Woche ab Montag. Heute ist umrandet, die Auswahl ist eine Petrol-Pill. */
export function Calendar({ className, classNames, ...props }: DayPickerProps) {
  return (
    <DayPicker
      locale={de}
      weekStartsOn={1}
      showOutsideDays
      className={cn('p-2 text-[13px]', className)}
      classNames={{
        months: 'relative flex flex-col gap-4 sm:flex-row sm:gap-6',
        month: 'grid gap-2',
        month_caption: 'flex h-8 items-center px-2 font-semibold capitalize',
        caption_label: 'flex items-center gap-1 text-[14px] [&>svg]:size-3.5 [&>svg]:text-muted-foreground',
        dropdowns: 'flex items-center gap-1',
        dropdown_root: 'relative inline-flex h-8 items-center rounded-md px-2 hover:bg-primary/8 has-focus-visible:ring-2 has-focus-visible:ring-ring/50',
        dropdown: 'absolute inset-0 cursor-pointer opacity-0',
        nav: 'absolute right-0 top-0 flex gap-1',
        button_previous:
          'grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-primary/8 hover:text-foreground disabled:opacity-40',
        button_next:
          'grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-primary/8 hover:text-foreground disabled:opacity-40',
        month_grid: 'border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 pb-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground',
        week: 'flex',
        day: 'num size-9 p-0 text-center',
        day_button:
          'grid size-9 cursor-pointer place-items-center rounded-full outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50',
        today: '[&>button]:shadow-[inset_0_0_0_1.5px_var(--primary)] [&>button]:font-semibold',
        selected:
          '[&>button]:bg-gradient-to-b [&>button]:from-primary-hi [&>button]:to-primary [&>button]:text-primary-foreground [&>button]:shadow-[var(--shadow-xs)]',
        range_start: 'rounded-l-full bg-primary/12 [&>button]:bg-gradient-to-b [&>button]:from-primary-hi [&>button]:to-primary [&>button]:text-primary-foreground',
        range_end: 'rounded-r-full bg-primary/12 [&>button]:bg-gradient-to-b [&>button]:from-primary-hi [&>button]:to-primary [&>button]:text-primary-foreground',
        range_middle: 'bg-primary/12 [&>button]:rounded-none [&>button]:bg-none! [&>button]:text-foreground! [&>button]:shadow-none!',
        outside: 'text-muted-foreground/55',
        disabled: 'pointer-events-none opacity-35',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? <ChevronLeft className="size-4" /> : orientation === 'down' ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />,
      }}
      {...props}
    />
  );
}
