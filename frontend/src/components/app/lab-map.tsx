import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { cn } from '@/lib/utils';

export interface MapPoint {
  id: number;
  name: string;
  position: [number, number];
}

const GERMANY: L.LatLngTuple = [51.16, 10.45];
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * OpenStreetMap-Karte mit einem Punkt je Labor. Punkte sind Vektorkreise (keine Marker-Bilder),
 * Namen kommen als Text in den Tooltip, nie als HTML.
 */
export function LabMap({
  points,
  selectedId,
  onSelect,
  className,
}: {
  points: MapPoint[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<number, L.CircleMarker>());
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const m = L.map(el.current!, { center: GERMANY, zoom: 6, zoomSnap: 0.5, scrollWheelZoom: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende',
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    map.current = m;
    // Die Karte sitzt in einem Flex-Layout und kennt ihre Größe erst nach dem ersten Layout.
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current!;
    const layer = L.layerGroup().addTo(m);
    const byId = markers.current;
    byId.clear();
    for (const p of points) {
      const label = document.createElement('span');
      label.textContent = p.name;
      const c = L.circleMarker(p.position, { radius: 7, weight: 2, color: css('--card') || '#fff', fillColor: css('--primary') || '#317c92', fillOpacity: 1 })
        .bindTooltip(label, { direction: 'top', offset: [0, -8] })
        .on('click', () => select.current(p.id))
        .addTo(layer);
      byId.set(p.id, c);
    }
    if (points.length > 1) m.fitBounds(L.latLngBounds(points.map((p) => p.position)), { padding: [48, 48], maxZoom: 9 });
    else if (points.length === 1) m.setView(points[0]!.position, 9);
    return () => {
      layer.remove();
    };
  }, [points]);

  useEffect(() => {
    for (const [id, c] of markers.current) {
      const on = id === selectedId;
      c.setStyle({ radius: on ? 10 : 7, fillColor: css(on ? '--highlight' : '--primary') });
      if (on) {
        c.bringToFront().openTooltip();
        map.current?.panTo(c.getLatLng());
      } else c.closeTooltip();
    }
  }, [selectedId, points]);

  return (
    // isolate: Leaflet-Ebenen (z-index bis 1000) bleiben unter Dialogen und Menüs.
    <div
      role="region"
      aria-label="Karte der Labore"
      className={cn(
        'isolate overflow-hidden rounded-[inherit] bg-muted font-sans',
        'dark:[&_.leaflet-tile-pane]:[filter:invert(1)_hue-rotate(180deg)_brightness(0.9)_contrast(0.9)]',
        className,
      )}
    >
      {/* Eigenes Element für Leaflet: es setzt Klassen direkt am Knoten, die React sonst überschreiben würde. */}
      <div ref={el} className="h-full w-full" />
    </div>
  );
}
