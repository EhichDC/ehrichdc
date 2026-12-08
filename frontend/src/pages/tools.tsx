import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Download, FileSpreadsheet, Info, Loader2, Route as RouteIcon, Settings2, Square } from 'lucide-react';
import { exportDownloadUrl, exportPage, useCircleSettings, useCountries, useDistribution, type DistributionResult } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { notify } from '@/components/ui/toaster';
import type { NavItem } from '@/lib/access';

const km = (d: number | string) => `${Number(d).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;

/** Verteilung nach PLZ simulieren und alle Kontakte als CSV exportieren. */
export function ToolsPage({ nav }: { nav: NavItem[] }) {
  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader title="Tools" description="Verteilung prüfen und Kontakte exportieren" />
      <div className="mt-6 grid max-w-[1180px] gap-5">
        <DistributionCard settings={nav.find((i) => i.id === 'settings')} />
        <ExportCard />
      </div>
    </main>
  );
}

function DistributionCard({ settings }: { settings?: NavItem }) {
  const { data: countries } = useCountries();
  const { data: circle } = useCircleSettings();
  const dist = useDistribution();
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('de');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ zip: string; country: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const z = zip.trim();
    if (!z) return setError('Bitte eine Postleitzahl eingeben.');
    setError(null);
    try {
      await dist.mutateAsync({ zip: z, country, email: email.trim() });
      setAsked({ zip: z, country });
    } catch {
      notify.error('Verteilung nicht geprüft', 'Bitte erneut versuchen.');
    }
  }

  const options = countries?.length ? countries.map((c) => ({ value: c.country_code.toLowerCase(), label: c.country_name })) : [{ value: 'de', label: 'Deutschland' }, { value: 'at', label: 'Österreich' }];
  const result = dist.data;

  return (
    <Card className="p-6" aria-labelledby="dist-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="dist-title" className="text-[15px] font-semibold">
            Verteilung prüfen
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Zeigt, welches Labor einen neuen Kontakt aus dieser Postleitzahl bekäme.
          </p>
        </div>
        {settings &&
          (settings.to ? (
            <Button variant="ghost" size="sm" asChild>
              <Link to={settings.to}>
                <Settings2 /> Verteilungseinstellungen
              </Link>
            </Button>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <a href={settings.href}>
                <Settings2 /> Verteilungseinstellungen
              </a>
            </Button>
          ))}
      </div>

      <form onSubmit={submit} noValidate className="mt-5 grid items-start gap-4 md:grid-cols-[160px_200px_minmax(0,320px)_auto]">
        <FormField label="Postleitzahl" required error={error}>
          <Input value={zip} onChange={(e) => (setZip(e.target.value), setError(null))} inputMode="numeric" autoFocus />
        </FormField>
        <FormField label="Land">
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger>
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
        </FormField>
        <FormField label="E-Mail-Adresse" hint="Optional: berücksichtigt einen bestehenden Kontakt">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <Button type="submit" className="md:mt-[26px]" disabled={dist.isPending}>
          {dist.isPending ? <Loader2 className="animate-spin" /> : <RouteIcon />}
          Verteilung simulieren
        </Button>
      </form>

      {asked && !dist.isPending && (
        <div className="mt-6 border-t border-[var(--control-line)] pt-5" aria-live="polite">
          {result === null ? (
            <EmptyState title={`${asked.zip} wird nicht verteilt`}>Die Postleitzahl steht nicht in der Verteilungsliste für {options.find((o) => o.value === asked.country)?.label ?? asked.country}.</EmptyState>
          ) : result ? (
            <DistributionResultView result={result} zip={asked.zip} circle={circle} />
          ) : null}
        </div>
      )}
    </Card>
  );
}

function DistributionResultView({
  result,
  zip,
  circle,
}: {
  result: DistributionResult;
  zip: string;
  circle?: { radius_start: string; radius_inc: string; radius_max: string };
}) {
  const p = result.patient || null;
  // getLocation() liefert seit 2021 keine Koordinaten mehr: dann ist jede Entfernung 0
  const hasDistance = result.labs.some((l) => Number(l.dist) > 0);
  return (
    <div className="grid gap-5">
      {p && (
        <div className="rounded-[14px] bg-primary/6 px-4 py-3 text-sm">
          <div className="text-[13px] font-medium text-muted-foreground">Bestehender Kontakt zu dieser E-Mail-Adresse</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <Link to={`/kontakte/${p.id}`} className="font-medium text-primary-dark hover:underline">
              {p.patientmeta?.name || 'Ohne Namen'}
            </Link>
            {p.patientmeta?.zip && <span>PLZ {p.patientmeta.zip}</span>}
            <span>Labor: {p.lab?.name ?? 'keins'}</span>
          </div>
        </div>
      )}

      {!result.labs.length ? (
        <EmptyState title="Kein Labor im Suchradius">Ein Kontakt aus {zip} würde keinem Labor zugeordnet.</EmptyState>
      ) : (
        <div>
          {hasDistance ? (
            <p className="text-[13px] text-muted-foreground">
              Das oberste Labor bekäme den Kontakt: zuerst das mit den wenigsten neuen Kontakten im Prüfzeitraum.
              {circle && ` Suchradius ${circle.radius_start} bis ${circle.radius_max} km in Schritten von ${circle.radius_inc} km.`}
            </p>
          ) : (
            <div role="note" className="flex gap-2.5 rounded-[14px] bg-muted px-4 py-3 text-[13px]">
              <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <p>
                <span className="font-medium">Entfernungen werden nicht berechnet.</span> Die Geokodierung ist abgeschaltet. Deshalb kommen alle aktiven Labore des Landes in
                Frage, für die keine alten Koordinaten gespeichert sind. Das oberste Labor bekäme den Kontakt: das mit den wenigsten neuen Kontakten im Prüfzeitraum.
              </p>
            </div>
          )}
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">Labore für {zip} in Verteilungsreihenfolge</caption>
            <thead>
              <tr className="border-b border-[var(--control-line)] text-left text-[12px] font-medium text-muted-foreground">
                <th scope="col" className="w-10 py-2 pr-3 text-right font-medium">
                  #
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Labor
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Ort
                </th>
                {hasDistance && (
                  <th scope="col" className="py-2 pr-3 text-right font-medium">
                    Entfernung zu {zip}
                  </th>
                )}
                <th scope="col" className="py-2 text-right font-medium">
                  Neue Kontakte im Prüfzeitraum
                </th>
              </tr>
            </thead>
            <tbody>
              {result.labs.map((l, i) => (
                <tr key={l.lab.id} className={i === 0 ? 'bg-primary/6' : 'border-b border-[var(--control-line)]/60 last:border-0'}>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-muted-foreground">{i + 1}</td>
                  <td className="py-2.5 pr-3">
                    <span className="font-medium">{l.lab.name}</span>
                    {i === 0 && (
                      <Badge variant="ok" className="ml-2">
                        bekäme den Kontakt
                      </Badge>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">{l.lab.labmeta?.city ?? '–'}</td>
                  {hasDistance && <td className="py-2.5 pr-3 text-right tabular-nums">{km(l.dist)}</td>}
                  <td className="py-2.5 text-right tabular-nums">{l.patient_count_last_seven_days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

type ExportState = { phase: 'idle' } | { phase: 'running'; page: number; last: number | null } | { phase: 'done'; url: string } | { phase: 'stopped' } | { phase: 'failed' };

function ExportCard() {
  const [state, setState] = useState<ExportState>({ phase: 'idle' });
  const stop = useRef(false);

  async function run() {
    stop.current = false;
    setState({ phase: 'running', page: 1, last: null });
    try {
      for (let page = 1; ; page++) {
        if (stop.current) return setState({ phase: 'stopped' });
        const r = await exportPage(page);
        if (r.filename) {
          const url = exportDownloadUrl(r.filename);
          setState({ phase: 'done', url });
          window.location.assign(url);
          return;
        }
        if (!r.last_page) throw new Error('Unerwartete Antwort');
        setState({ phase: 'running', page: page + 1, last: r.last_page });
      }
    } catch {
      setState({ phase: 'failed' });
    }
  }

  const pct = state.phase === 'running' && state.last ? Math.round(((state.page - 1) / state.last) * 100) : 0;

  return (
    <Card className="p-6" aria-labelledby="export-title">
      <h2 id="export-title" className="text-[15px] font-semibold">
        Kontakte exportieren
      </h2>
      <p className="mt-0.5 max-w-[640px] text-[13px] text-muted-foreground">
        Alle Kontakte mit ihren Angaben als CSV-Datei. Die Datei enthält Patientendaten, also nur auf geschützten Geräten speichern und nicht weitergeben.
      </p>

      <div className="mt-5" aria-live="polite">
        {state.phase === 'running' ? (
          <div className="flex max-w-[520px] items-center gap-4">
            <div className="min-w-0 flex-1">
              <div
                role="progressbar"
                aria-label="Export"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(pct, 3)}%` }} />
              </div>
              <p className="mt-1.5 text-[13px] tabular-nums text-muted-foreground">
                {state.last ? `Teil ${Math.min(state.page, state.last)} von ${state.last} · ${pct} %` : 'Wird vorbereitet …'}
              </p>
            </div>
            <Button variant="outline" onClick={() => (stop.current = true)}>
              <Square /> Abbrechen
            </Button>
          </div>
        ) : state.phase === 'done' ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>Der Download startet. Falls nicht:</span>
            <Button variant="outline" asChild>
              <a href={state.url}>
                <Download /> CSV herunterladen
              </a>
            </Button>
            <Button variant="ghost" onClick={run}>
              Neu exportieren
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={run}>
              <FileSpreadsheet /> Export starten
            </Button>
            {state.phase === 'stopped' && <span className="text-[13px] text-muted-foreground">Export abgebrochen.</span>}
            {state.phase === 'failed' && (
              <span role="alert" className="text-[13px] text-destructive">
                Export fehlgeschlagen. Bitte erneut versuchen.
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
