import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useLabImageActions, useLabImages, type ImageKind, type LabImage } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { DragHandle, SortableList } from '@/components/ui/sortable-list';
import { notify } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';

const MAX_BYTES = 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png'];
const SECTIONS: { kind: ImageKind; title: string; item: string }[] = [
  { kind: 'bilder', title: 'Laborbilder', item: 'Bild' },
  { kind: 'zert', title: 'Zertifikate', item: 'Zertifikat' },
];

/** Bilder und Zertifikate der öffentlichen Laborseite: hochladen, sortieren, löschen. */
export function LabImages({ labId }: { labId: number }) {
  const { data, isLoading, isError } = useLabImages(labId, true);
  const { remove } = useLabImageActions(labId);
  const [deleting, setDeleting] = useState<{ img: LabImage; item: string } | null>(null);

  return (
    <Card className="p-6">
      <div>
        <h2 className="text-[15px] font-semibold">Bilder und Zertifikate</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Erscheinen auf der öffentlichen Laborseite in dieser Reihenfolge.</p>
      </div>

      {isError ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Bilder konnten nicht geladen werden.
        </p>
      ) : (
        <div className="mt-5 grid gap-7">
          {SECTIONS.map((s) => (
            <ImageSection key={s.kind} labId={labId} {...s} images={data?.[s.kind]} loading={isLoading} onDelete={(img) => setDeleting({ img, item: s.item })} />
          ))}
        </div>
      )}

      <details className="mt-6 text-[13px] text-muted-foreground">
        <summary className="cursor-pointer select-none font-medium text-foreground/80">Hinweise zu den Dateien</summary>
        <ul className="mt-2 list-disc space-y-0.5 pl-5">
          <li>Mögliche Dateiformate: JPEG, PNG</li>
          <li>Maximale Dateigröße: 1 MB (empfohlen: unter 300 KB)</li>
          <li>Empfohlene Auflösung: einheitlich bei allen Bildern</li>
          <li>Empfohlene Mindestbreite und -höhe: 300 px</li>
          <li>Optimaler Hintergrund: weiß</li>
        </ul>
      </details>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`${deleting?.item ?? 'Bild'} löschen?`}
        confirmLabel="Löschen"
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.img.id);
            notify.success(`${deleting!.item} gelöscht`);
            setDeleting(null);
          } catch {
            notify.error(`${deleting!.item} nicht gelöscht`, 'Bitte erneut versuchen.');
          }
        }}
      >
        <p>Die Datei wird endgültig entfernt und verschwindet von der Laborseite.</p>
      </ConfirmDialog>
    </Card>
  );
}

function ImageSection({
  labId,
  kind,
  title,
  item,
  images,
  loading,
  onDelete,
}: {
  labId: number;
  kind: ImageKind;
  title: string;
  item: string;
  images: LabImage[] | undefined;
  loading: boolean;
  onDelete: (img: LabImage) => void;
}) {
  const { upload, sort } = useLabImageActions(labId);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const busy = upload.isPending && upload.variables?.kind === kind;

  async function send(list: FileList | File[]) {
    const files = [...list];
    const wrongType = files.filter((f) => !TYPES.includes(f.type));
    const tooBig = files.filter((f) => TYPES.includes(f.type) && f.size > MAX_BYTES);
    const ok = files.filter((f) => TYPES.includes(f.type) && f.size <= MAX_BYTES);
    if (wrongType.length) notify.error(`${wrongType.length === 1 ? wrongType[0]!.name : `${wrongType.length} Dateien`}: nur JPEG oder PNG`);
    if (tooBig.length) notify.error(`${tooBig.length === 1 ? tooBig[0]!.name : `${tooBig.length} Dateien`}: größer als 1 MB`);
    if (!ok.length) return;
    try {
      await upload.mutateAsync({ kind, files: ok });
      notify.success(ok.length === 1 ? `${item} hochgeladen` : `${ok.length} Dateien hochgeladen`);
    } catch {
      notify.error('Hochladen fehlgeschlagen', 'Bitte erneut versuchen.');
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) send(e.dataTransfer.files);
  }

  return (
    <section aria-labelledby={`img-${kind}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`img-${kind}`} className="text-sm font-semibold">
          {title}
        </h3>
        {images && <span className="text-[13px] tabular-nums text-muted-foreground">{images.length}</span>}
      </div>

      <div className="mt-3">
        {loading ? (
          <div className="flex gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="size-[120px]" />
            ))}
          </div>
        ) : images?.length ? (
          <SortableList
            layout="grid"
            label={`${title}, sortierbar`}
            items={images}
            className="flex flex-wrap gap-3"
            onReorder={(ids) => sort.mutate({ kind, ids }, { onError: () => notify.error('Reihenfolge nicht gespeichert', 'Bitte erneut versuchen.') })}
            renderItem={(img, handle) => {
              const n = images.indexOf(img) + 1;
              return (
                <figure className="group relative size-[120px] overflow-hidden rounded-[14px] bg-muted ring-1 ring-[var(--control-line)]">
                  <img src={img.thumbnail_url} alt={`${item} ${n}`} className="size-full object-cover" loading="lazy" draggable={false} />
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-card/85 px-1.5 text-[11px] font-medium tabular-nums backdrop-blur">{n}</span>
                  <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                    <DragHandle handle={handle} label={`${item} ${n} verschieben`} className="size-7 bg-card/90 backdrop-blur" />
                    <Button variant="ghost" size="icon-sm" className="size-7 bg-card/90 backdrop-blur" aria-label={`${item} ${n} löschen`} onClick={() => onDelete(img)}>
                      <Trash2 />
                    </Button>
                  </div>
                </figure>
              );
            }}
          />
        ) : (
          <p className="text-[13px] text-muted-foreground">Noch keine {title}.</p>
        )}
      </div>

      <div
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          'mt-3 flex flex-wrap items-center gap-3 rounded-[14px] border border-dashed border-[var(--control-line)] px-4 py-3 transition-colors',
          over && 'border-primary bg-primary/6',
        )}
      >
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          className="sr-only"
          aria-label={`${title} hochladen`}
          onChange={(e) => (e.target.files && send(e.target.files), (e.target.value = ''))}
        />
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          {title} hochladen
        </Button>
        <span className="text-[13px] text-muted-foreground">oder Dateien hierher ziehen</span>
        <p className="basis-full text-[12px] leading-[1.45] text-muted-foreground">
          Mit dem Hochladen der Bilder bestätige ich, dass ich die Rechte besitze, dieses Bild zu verwenden. Außerdem habe ich die schriftliche Bestätigung der zu sehenden
          Personen eingeholt, um das jeweilige Bild zu veröffentlichen.
        </p>
      </div>
    </section>
  );
}
