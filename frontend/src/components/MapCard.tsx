import { useEffect, useMemo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { divIcon, type LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useStore } from '../state/store';
import type { Location } from '../types';
import { CollapseIcon, ExpandIcon, LocationIcon } from './icons';
import { formatTemperature } from './format';

function MapResizer({ expanded }: { expanded: boolean }) {
  const map = useMap();

  useEffect(() => {
    const frame = requestAnimationFrame(() => map.invalidateSize());
    return () => cancelAnimationFrame(frame);
  }, [expanded, map]);

  return null;
}

function buildWeatherMarker(location: Location) {
  const label = location.weather.condition || formatTemperature(location.weather.temperature_c) || 'Weather';
  const html = renderToStaticMarkup(
    <div className="flex flex-col items-center gap-1 text-white">
      <div className="rounded-full border border-white/20 bg-black/40 px-2 py-0.5 text-[10px] font-medium shadow-lg shadow-black/20 backdrop-blur-md">
        {label}
      </div>
      <div className="relative flex h-9 w-9 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-cyan-300/25 blur-md" />
        <div className="relative flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-slate-950/85 shadow-lg shadow-black/35">
          <LocationIcon className="h-3.5 w-3.5 text-cyan-100" />
        </div>
      </div>
    </div>,
  );

  return divIcon({
    html,
    className: 'weather-map-marker',
    iconSize: [48, 60],
    iconAnchor: [24, 52],
    popupAnchor: [0, -42],
  });
}

function MapShell({ expanded }: { expanded: boolean }) {
  const { locations } = useStore();

  const center = useMemo<LatLngExpression>(() => {
    if (locations.length === 0) return [1.3521, 103.8198];
    const lat = locations.reduce((sum, location) => sum + location.latitude, 0) / locations.length;
    const lng = locations.reduce((sum, location) => sum + location.longitude, 0) / locations.length;
    return [lat, lng];
  }, [locations]);
  const mapKey = useMemo(
    () => `${expanded ? 'expanded' : 'card'}-${locations.map((location) => location.id).join('-') || 'empty'}`,
    [expanded, locations],
  );

  return (
    <MapContainer
      center={center}
      zoom={locations.length > 0 ? 10 : 7}
      scrollWheelZoom
      className="h-full w-full"
      key={mapKey}
    >
      <MapResizer expanded={expanded} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {locations.map((location) => (
        <Marker
          key={location.id}
          position={[location.latitude, location.longitude]}
          icon={buildWeatherMarker(location)}
        >
          <Popup>
            <div className="space-y-1">
              <div className="font-medium text-slate-900">
                {location.weather.area || 'Saved location'}
              </div>
              <div className="text-sm text-slate-600">
                {location.weather.condition || 'Conditions unavailable'}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export function MapCard() {
  const { locations, mapExpanded, setMapExpanded } = useStore();
  const hasLocations = locations.length > 0;

  useEffect(() => {
    if (!mapExpanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mapExpanded]);

  return (
    <>
      <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-black/20 shadow-2xl shadow-slate-950/20 backdrop-blur-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
              <LocationIcon className="h-3 w-3" />
              <span>Map</span>
            </div>
            <p className="mt-1 text-sm text-white/78">
              {hasLocations ? `${locations.length} saved location${locations.length === 1 ? '' : 's'}` : 'Add locations to see them pinned'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMapExpanded(true)}
            disabled={!hasLocations}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.14] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ExpandIcon className="h-3.5 w-3.5" />
            <span>Fullscreen</span>
          </button>
        </div>
        <div className="h-[19rem]">
          {hasLocations ? (
            <MapShell expanded={false} />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_60%)]">
              <div className="text-center">
                <p className="text-sm font-medium text-white/80">No saved locations yet</p>
                <p className="mt-1 text-xs text-white/55">Add a coordinate from the sidebar to populate the map.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {mapExpanded && hasLocations && (
        <div className="fixed inset-0 z-50 bg-slate-950/72 p-3 backdrop-blur-sm sm:p-6">
          <div className="flex h-full flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/90 shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
                  <LocationIcon className="h-3 w-3" />
                  <span>Fullscreen map</span>
                </div>
                <p className="mt-1 text-sm text-white/78">All saved locations are pinned with live weather labels.</p>
              </div>
              <button
                type="button"
                onClick={() => setMapExpanded(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.14]"
              >
                <CollapseIcon className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <MapShell expanded />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
