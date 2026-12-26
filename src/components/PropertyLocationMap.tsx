'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { NearbyLandmark } from '../data/realEstateData';
import { getLandmarkMeta, isValidLatLng } from '../lib/landmarks';

export interface PropertyLocationMapProps {
  latitude?: number | null;
  longitude?: number | null;
  propertyTitle: string;
  landmarks?: NearbyLandmark[];
  activeLandmarkId?: string | null;
  editable?: boolean;
  heightClassName?: string;
  onChangeCoords?: (lat: number, lng: number) => void;
  onSelectLandmark?: (id: string) => void;
}

const DEFAULT_INDIA_CENTER: [number, number] = [19.076, 72.8777];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createPropertyIcon(): L.DivIcon {
  return L.divIcon({
    className: 'kanso-property-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:9999px;background:#141311;border:3px solid #FFFFFF;box-shadow:0 10px 26px rgba(20,19,17,0.42);">
      <span style="width:12px;height:12px;border-radius:9999px;background:#D96B27;display:block;"></span>
    </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function createLandmarkIcon(landmark: NearbyLandmark, isActive: boolean): L.DivIcon {
  const meta = getLandmarkMeta(landmark.category);
  const size = isActive ? 38 : 32;
  const ring = isActive
    ? `box-shadow:0 0 0 4px ${meta.color}33,0 10px 22px rgba(20,19,17,0.28);transform:scale(1.06);`
    : 'box-shadow:0 6px 16px rgba(20,19,17,0.22);';

  return L.divIcon({
    className: 'kanso-landmark-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:#FFFFFF;border:2.5px solid ${meta.color};color:${meta.color};${ring}transition:transform 0.18s ease;">
      <svg xmlns="http://www.w3.org/2000/svg" width="${isActive ? 17 : 15}" height="${isActive ? 17 : 15}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${meta.svgPath}</svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function PropertyLocationMap({
  latitude,
  longitude,
  propertyTitle,
  landmarks = [],
  activeLandmarkId = null,
  editable = false,
  heightClassName = 'h-[380px] sm:h-[430px]',
  onChangeCoords,
  onSelectLandmark,
}: PropertyLocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const propMarkerRef = useRef<L.Marker | null>(null);
  const landmarkLayerRef = useRef<L.LayerGroup | null>(null);
  const landmarkMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const onChangeCoordsRef = useRef(onChangeCoords);
  const onSelectLandmarkRef = useRef(onSelectLandmark);

  useEffect(() => {
    onChangeCoordsRef.current = onChangeCoords;
    onSelectLandmarkRef.current = onSelectLandmark;
  }, [onChangeCoords, onSelectLandmark]);

  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    isValidLatLng(latitude, longitude);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = hasCoords
      ? [latitude as number, longitude as number]
      : DEFAULT_INDIA_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: hasCoords ? 14 : 6,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    // Free CARTO Voyager tiles (no API key required)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OSM</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    landmarkLayerRef.current = L.layerGroup().addTo(map);

    if (editable) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onChangeCoordsRef.current?.(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6)),
        );
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      propMarkerRef.current = null;
      landmarkLayerRef.current = null;
      landmarkMarkersRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable]);

  // Sync property marker & landmark markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = landmarkLayerRef.current;
    if (!map || !layer) return;

    if (hasCoords) {
      const pos: [number, number] = [latitude as number, longitude as number];
      if (!propMarkerRef.current) {
        const marker = L.marker(pos, {
          icon: createPropertyIcon(),
          draggable: editable,
          zIndexOffset: 500,
        }).addTo(map);

        marker.bindTooltip(
          `<strong>${escapeHtml(propertyTitle || 'Property')}</strong>${editable ? '<br/><span style="opacity:.7">Drag pin to adjust</span>' : ''}`,
          {
            direction: 'top',
            offset: [0, -22],
            className: 'kanso-map-tooltip',
          },
        );

        if (editable) {
          marker.on('dragend', () => {
            const p = marker.getLatLng();
            onChangeCoordsRef.current?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
          });
        }
        propMarkerRef.current = marker;
      } else {
        propMarkerRef.current.setLatLng(pos);
      }
    } else if (propMarkerRef.current) {
      propMarkerRef.current.remove();
      propMarkerRef.current = null;
    }

    // Refresh landmark pins
    layer.clearLayers();
    landmarkMarkersRef.current.clear();

    const boundsPoints: [number, number][] = hasCoords
      ? [[latitude as number, longitude as number]]
      : [];

    for (const lm of landmarks) {
      if (
        typeof lm.latitude !== 'number' ||
        typeof lm.longitude !== 'number' ||
        !isValidLatLng(lm.latitude, lm.longitude)
      ) {
        continue;
      }

      const pos: [number, number] = [lm.latitude, lm.longitude];
      boundsPoints.push(pos);
      const isActive = activeLandmarkId === lm.id;
      const meta = getLandmarkMeta(lm.category);

      const marker = L.marker(pos, {
        icon: createLandmarkIcon(lm, isActive),
        zIndexOffset: isActive ? 450 : 200,
      }).addTo(layer);

      const distText = lm.distance ? ` · ${escapeHtml(lm.distance)}` : '';
      const timeText = lm.travelTime ? `<br/><span style="opacity:.75">${escapeHtml(lm.travelTime)}</span>` : '';

      marker.bindTooltip(
        `<div style="font-size:12px;line-height:1.35">
          <div style="font-weight:700;color:${meta.color};font-size:10px;text-transform:uppercase;letter-spacing:.08em">${escapeHtml(meta.label)}</div>
          <div style="font-weight:700;color:#141311">${escapeHtml(lm.name)}${distText}</div>
          ${timeText}
        </div>`,
        {
          direction: 'top',
          offset: [0, -18],
          className: 'kanso-map-tooltip',
        },
      );

      marker.on('click', () => {
        onSelectLandmarkRef.current?.(lm.id);
      });

      landmarkMarkersRef.current.set(lm.id, marker);
    }

    if (activeLandmarkId) {
      const targetMarker = landmarkMarkersRef.current.get(activeLandmarkId);
      if (targetMarker) {
        map.flyTo(targetMarker.getLatLng(), Math.max(map.getZoom(), 14), { duration: 0.6 });
        targetMarker.openTooltip();
      }
      return;
    }

    if (!editable && boundsPoints.length > 1) {
      const bounds = L.latLngBounds(boundsPoints);
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
    } else if (hasCoords) {
      map.setView([latitude as number, longitude as number], editable ? Math.max(map.getZoom(), 13) : 14);
    }
  }, [hasCoords, latitude, longitude, propertyTitle, landmarks, activeLandmarkId, editable]);

  return (
    <div
      className={`relative w-full ${heightClassName} rounded-[24px] overflow-hidden border border-[#E8E4DE] bg-[#F2EEE8] z-0`}
    >
      <div ref={containerRef} className="w-full h-full z-0" />
      {editable && !hasCoords && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[400] rounded-full bg-[#141311]/90 px-4 py-1.5 text-[12px] font-medium text-white shadow-lg">
          Click anywhere on the map to drop the property pin
        </div>
      )}
    </div>
  );
}
