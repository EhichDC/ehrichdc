import { useState, type FormEvent } from 'react';
import { Globe, Loader2, MapPin, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ZIP_LIMIT, searchZips, useCountries, useCountryActions, useZipActions, useZipSearch, type Country } from '@/api/hooks';
import { PageHeader } from '@/components/app/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input, InputGroup } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { notify } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { useDebounced } from '@/lib/use-debounced';

/** Länder und ihre Postleitzahlen pflegen. */
export function ZipCodesPage() {
  const { data: countries, isLoading, isError } = useCountries();
  const { remove } = useCountryActions();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Partial<Country> | null>(null);
  const [deleting, setDeleting] = useState<Country | null>(null);

  // Ohne Auswahl: Deutschland bzw. das erste Land
  const selected = countries?.find((c) => c.id === selectedId) ?? countries?.find((c) => c.country_code.toUpperCase() === 'DE') ?? countries?.[0] ?? null;

  return (
    <main className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
      <PageHeader title="Postleitzahlen" description="Länder und ihre Postleitzahlen" />

      <div className="mt-6 grid max-w-[1180px] items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold">Länder</h2>
            <Button size="sm" variant="outline" onClick={() => setEditing({})}>
              <Plus /> Land
            </Button>
          </div>
          <div className="-mx-2 mt-3">
            {isLoading ? (
              <div className="grid gap-2 px-2">
                <Skeleton className="h-11" />
                <Skeleton className="h-11" />
              </div>
            ) : isError ? (
              <EmptyState title="Länder konnten nicht geladen werden" />
            ) : !countries?.length ? (
              <EmptyState icon={<Globe />} title="Noch keine Länder" />
            ) : (
              <ul aria-label="Länder" className="grid gap-0.5">
                {countries.map((c) => {
                  const active = c.id === selected?.id;
                  return (
                    <li key={c.id} className={cn('group flex items-center gap-1 rounded-[12px] pr-1', active ? 'bg-primary/10' : 'hover:bg-primary/4')}>
                      <button
                        type="button"
                        aria-current={active || undefined}
                        onClick={() => setSelectedId(c.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="grid h-6 min-w-9 place-items-center rounded-md bg-muted px-1.5 font-mono text-[12px] font-medium uppercase text-muted-foreground">
                          {c.country_code}
                        </span>
                        <span className={cn('truncate', active && 'font-medium')}>{c.country_name}</span>
                      </button>
                      <div className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                        <Button variant="ghost" size="icon-sm" aria-label={`${c.country_name} bearbeiten`} onClick={() => setEditing(c)}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`${c.country_name} löschen`} onClick={() => setDeleting(c)}>
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        {selected ? <ZipPanel key={selected.id} country={selected} /> : !isLoading && <Card className="p-5" />}
      </div>

      {editing && <CountryDialog country={editing} onClose={() => setEditing(null)} onSaved={(c) => setSelectedId(c.id)} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`${deleting?.country_name ?? ''} löschen?`}
        confirmLabel="Land löschen"
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.id);
            notify.success('Land gelöscht', deleting!.country_name);
            if (deleting!.id === selectedId) setSelectedId(null);
            setDeleting(null);
          } catch {
            notify.error('Land nicht gelöscht', 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>Die Postleitzahlen des Landes werden nicht mitgelöscht, sind danach aber keinem Land mehr zugeordnet.</p>
      </ConfirmDialog>
    </main>
  );
}

function ZipPanel({ country }: { country: Country }) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim(), 250);
  const { data, isFetching } = useZipSearch(country.id, q);
  const { add, remove } = useZipActions();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const zip = draft.trim();
    if (!zip) return setError('Bitte eine Postleitzahl eingeben.');
    setChecking(true);
    try {
      // Der Server prüft nicht auf Dubletten, also vorher nachsehen
      const hits = await searchZips(country.id, zip);
      if (hits.some((z) => z.zip_code === zip)) return setError(`${zip} ist schon eingetragen.`);
      await add.mutateAsync({ zip_code: zip, country_id: country.id });
      notify.success('Postleitzahl hinzugefügt', `${zip} · ${country.country_name}`);
      setDraft('');
      setError(null);
    } catch {
      notify.error('Postleitzahl nicht hinzugefügt', 'Bitte erneut versuchen.');
    } finally {
      setChecking(false);
    }
  }

  async function del(id: number, zip: string) {
    try {
      await remove.mutateAsync(id);
      notify.success('Postleitzahl gelöscht', zip);
    } catch {
      notify.error('Postleitzahl nicht gelöscht', 'Bitte erneut versuchen.');
    }
  }

  const results = q ? (data ?? []) : [];

  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold">Postleitzahlen · {country.country_name}</h2>

      <form onSubmit={submit} noValidate className="mt-4">
        <div className="flex gap-2">
          <Input
            value={draft}
            onChange={(e) => (setDraft(e.target.value), setError(null))}
            placeholder="Neue Postleitzahl"
            aria-label="Neue Postleitzahl"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? 'zip-error' : undefined}
            inputMode="numeric"
            className="max-w-[220px]"
          />
          <Button type="submit" variant="outline" disabled={checking}>
            {checking ? <Loader2 className="animate-spin" /> : <Plus />}
            Hinzufügen
          </Button>
        </div>
        {error && (
          <p id="zip-error" role="alert" className="mt-1.5 text-[13px] text-destructive">
            {error}
          </p>
        )}
      </form>

      <div className="mt-5 border-t border-[var(--control-line)] pt-5">
        <InputGroup
          icon={isFetching && q ? <Loader2 className="animate-spin" /> : <Search />}
          placeholder="Postleitzahl suchen, z. B. 441"
          aria-label="Postleitzahl suchen"
          className="max-w-[320px]"
          value={query}
          inputMode="numeric"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
        />

        {!q ? (
          <EmptyState icon={<MapPin />} title="Postleitzahl suchen">
            Ganze Postleitzahl oder einen Teil davon eingeben.
          </EmptyState>
        ) : data && !results.length ? (
          <EmptyState title="Nichts gefunden">Keine Postleitzahl in {country.country_name} enthält „{q}“.</EmptyState>
        ) : (
          <>
            <ul aria-label="Gefundene Postleitzahlen" className="mt-4 flex flex-wrap gap-2">
              {results.map((z) => (
                <li key={z.id} className="flex items-center gap-0.5 rounded-full bg-muted py-0.5 pl-3 pr-0.5 font-mono text-sm tabular-nums">
                  {z.zip_code}
                  <Button variant="ghost" size="icon-sm" className="size-7 rounded-full" aria-label={`${z.zip_code} löschen`} onClick={() => del(z.id, z.zip_code)}>
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
            {results.length >= ZIP_LIMIT && <p className="mt-3 text-[13px] text-muted-foreground">Die ersten {ZIP_LIMIT} Treffer. Für weitere die Suche genauer fassen.</p>}
          </>
        )}
      </div>
    </Card>
  );
}

function CountryDialog({ country, onClose, onSaved }: { country: Partial<Country>; onClose: () => void; onSaved: (c: Country) => void }) {
  const { save } = useCountryActions();
  const [name, setName] = useState(country.country_name ?? '');
  const [code, setCode] = useState(country.country_code ?? '');
  const [touched, setTouched] = useState(false);
  const errors = { name: !name.trim() ? 'Bitte einen Namen eingeben.' : null, code: !code.trim() ? 'Bitte ein Kürzel eingeben.' : null };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.name || errors.code) return;
    try {
      const saved = await save.mutateAsync({ id: country.id, country_name: name.trim(), country_code: code.trim() });
      notify.success(country.id ? 'Land gespeichert' : 'Land angelegt', name.trim());
      onSaved(saved);
      onClose();
    } catch {
      notify.error('Land nicht gespeichert', 'Bitte erneut versuchen.');
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[min(440px,calc(100vw-32px))]">
        <DialogTitle>{country.id ? 'Land bearbeiten' : 'Neues Land'}</DialogTitle>
        <DialogDescription className="sr-only">Name und Länderkürzel</DialogDescription>
        <form id="country-form" onSubmit={submit} noValidate className="mt-5 grid gap-4">
          <FormField label="Name" required error={touched ? errors.name : null}>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </FormField>
          <FormField label="Kürzel" required hint="Zwei Buchstaben, z. B. DE" error={touched ? errors.code : null}>
            <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={3} className="w-24 uppercase" />
          </FormField>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Abbrechen</Button>
          </DialogClose>
          <Button type="submit" form="country-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
