import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/** Kompakter Filter in der Werkzeugleiste. Die erste Option ist „kein Filter“; weicht der Wert ab, wird er hervorgehoben. */
export function FilterSelect<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
}) {
  const active = value !== options[0]!.value;
  return (
    <Select value={value} onValueChange={(v) => onChange(v as V)}>
      <SelectTrigger look="glass" active={active} aria-label={label} className="h-8 w-auto gap-1.5 text-[13px]">
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
