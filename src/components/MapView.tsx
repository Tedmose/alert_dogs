import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import { HeatLayer } from 'leaflet.heat';
import { CENTER, ZOOM } from '@/lib/constants';
import type { PublicReport } from '@/lib/types';
import { countColor } from '@/components/ui';

export type MapKind = 'street' | 'satellite';

export interface MapProps {
  reports: PublicReport[];
  mapKind: MapKind;
  showHeat: boolean;
  center?: { lat: number; lng: number } | null;
  onMapClick?: (lat: number, lng: number) => void;
  markerLat?: number | null;
  markerLng?: number | null;
  onMarkerDrag?: (lat: number, lng: number) => void;
  interactiveMarker?: boolean;
  onReportClick?: (report: PublicReport) => void;
  recenterSignal?: number;
}

const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; مساهمو <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
});

const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19,
  attribution: 'صور الأقمار الصناعية &copy; Esri, Maxar, Earthstar Geographics',
});

const labelsLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19,
  attribution: '',
});

function makeIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function MapView(props: MapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<L.Layer | null>(null);
  const heatRef = useRef<L.Layer | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const clickCb = useRef(props.onMapClick);
  clickCb.current = props.onMapClick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [CENTER.lat, CENTER.lng],
      zoom: ZOOM,
      zoomControl: true,
      attributionControl: true,
    });
    streetLayer.addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (props.mapKind === 'satellite') {
      map.removeLayer(streetLayer);
      satelliteLayer.addTo(map);
      labelsLayer.addTo(map);
    } else {
      map.removeLayer(satelliteLayer);
      map.removeLayer(labelsLayer);
      streetLayer.addTo(map);
    }
  }, [props.mapKind]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (clusterRef.current) {
      map.removeLayer(clusterRef.current);
      clusterRef.current = null;
    }
    if (props.showHeat || props.reports.length === 0) {
      return;
    }
    const group = new MarkerClusterGroup() as unknown as L.Layer & { addLayer(l: L.Layer): unknown };
    props.reports.forEach((r) => {
      const lat = r.public_location?.lat;
      const lng = r.public_location?.lng;
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      const color = countColor(r.estimated_count);
      const marker = L.marker([lat, lng], { icon: makeIcon(color) });
      const popup = `
        <div style="direction:rtl;text-align:right;font-family:inherit;min-width:180px">
          <div style="font-weight:700;margin-bottom:4px">${r.tracking_code}</div>
          <div>العدد التقديري: <b style="color:${color}">${r.estimated_count}</b></div>
          <div style="margin-top:2px">${new Date(r.submitted_at).toLocaleString('ar-DZ')}</div>
          ${r.place_hint ? `<div style="margin-top:2px;color:#475569">${r.place_hint}</div>` : ''}
        </div>`;
      marker.bindPopup(popup);
      marker.on('click', () => props.onReportClick?.(r));
      group.addLayer(marker);
    });
    group.addTo(map);
    clusterRef.current = group;
  }, [props.reports, props.showHeat, props.onReportClick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (heatRef.current) {
      map.removeLayer(heatRef.current);
      heatRef.current = null;
    }
    if (!props.showHeat) return;
    const points = props.reports
      .map((r) => r.public_location)
      .filter((p): p is { lat: number; lng: number } => !!p && typeof p.lat === 'number')
      .map((p) => [p.lat, p.lng, 0.6] as [number, number, number]);
    if (points.length === 0) return;
    const heat = new HeatLayer(points as never, {
      radius: 28,
      blur: 18,
      maxZoom: 17,
      max: 1.0,
      gradient: { 0.2: '#16a34a', 0.5: '#ea580c', 0.8: '#dc2626' },
    } as never) as unknown as L.Layer;
    heat.addTo(map);
    heatRef.current = heat;
  }, [props.reports, props.showHeat]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const handler = (e: L.LeafletMouseEvent) => {
      clickCb.current?.(e.latlng.lat, e.latlng.lng);
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (props.markerLat == null || props.markerLng == null) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([props.markerLat, props.markerLng]);
    } else {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:26px;height:26px;border-radius:50%;background:#0f766e;border:4px solid #fff;box-shadow:0 0 0 2px rgba(15,118,110,.35)"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      const marker = L.marker([props.markerLat, props.markerLng], { icon, draggable: !!props.interactiveMarker });
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        props.onMarkerDrag?.(p.lat, p.lng);
      });
      marker.addTo(map);
      markerRef.current = marker;
    }
  }, [props.markerLat, props.markerLng, props.interactiveMarker, props.onMarkerDrag]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || props.center == null) return;
    map.setView([props.center.lat, props.center.lng], Math.max(map.getZoom(), 15));
  }, [props.center]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || props.recenterSignal == null) return;
    map.setView([CENTER.lat, CENTER.lng], ZOOM);
  }, [props.recenterSignal]);

  return <div ref={containerRef} className="h-full w-full" aria-label="خريطة تفاعلية" />;
}

export function MapLegend() {
  return (
    <div className="absolute bottom-4 right-4 z-[500] bg-white/95 rounded-lg shadow-lg border border-slate-200 p-3 text-xs space-y-1.5" dir="rtl">
      <p className="font-bold text-slate-700">مفتاح الخريطة</p>
      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full inline-block" style={{ background: '#16a34a' }} /> 1–3 حيوانات</div>
      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full inline-block" style={{ background: '#ea580c' }} /> 4–9 حيوانات</div>
      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full inline-block" style={{ background: '#dc2626' }} /> 10 فأكثر</div>
      <p className="text-slate-400 pt-1 border-t border-slate-100">المواقع تظهر بدقة تقريبية لحماية الخصوصية.</p>
    </div>
  );
}
