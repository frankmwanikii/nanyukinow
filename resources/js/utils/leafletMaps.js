import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
    exploreDotDataUrl,
    listingTitleMarkerDataUrl,
    listingTitleMarkerMetrics,
    mapPinDataUrl,
    truncateMapLabel,
} from '@/utils/mapPin';

export const NANYUKI = { lat: -0.0167, lng: 37.0728 };

/**
 * Esri World Street Map: modern street basemap, no API key for normal web use.
 * (Carto Voyager now shows "API KEY REQUIRED" without a Carto account.)
 * Tile path is z/y/x (not z/x/y).
 */
const ESRI_STREET =
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTR =
    'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, TomTom, FAO, NOAA, USGS';

export function leafletPinIcon({
    active = false,
    teardrop = false,
    title = '',
    explore = false,
} = {}) {
    if (teardrop && title) {
        const m = listingTitleMarkerMetrics(title);
        return L.icon({
            iconUrl: listingTitleMarkerDataUrl(title),
            iconSize: [m.width, m.height],
            iconAnchor: [Math.round(m.width / 2), m.height - 2],
            popupAnchor: [0, -(m.height - 8)],
            className: 'nn-leaflet-pin nn-leaflet-listing-marker',
            alt: truncateMapLabel(title),
        });
    }

    if (explore) {
        if (active && title) {
            const m = listingTitleMarkerMetrics(title);
            return L.icon({
                iconUrl: listingTitleMarkerDataUrl(title),
                iconSize: [m.width, m.height],
                iconAnchor: [Math.round(m.width / 2), m.height - 2],
                popupAnchor: [0, -(m.height - 8)],
                className: 'nn-leaflet-pin nn-leaflet-explore-active',
                alt: truncateMapLabel(title),
            });
        }

        const size = active ? 22 : 16;
        return L.icon({
            iconUrl: exploreDotDataUrl({ active }),
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            className: 'nn-leaflet-pin nn-leaflet-explore-dot',
            alt: truncateMapLabel(title || 'Place'),
        });
    }

    const size = [40, 48];
    const anchor = [20, 44];

    return L.icon({
        // teardrop = listing/directions (mustard); else legacy pin.
        iconUrl: teardrop
            ? mapPinDataUrl({ fill: '#f2b82e' })
            : mapPinDataUrl({ active }),
        iconSize: size,
        iconAnchor: anchor,
        popupAnchor: [0, -anchor[1] + 6],
        className: 'nn-leaflet-pin',
    });
}

export function createOsmMap(
    container,
    { center = NANYUKI, zoom = 13, zoomControl = true } = {},
) {
    const map = L.map(container, {
        center: [center.lat, center.lng],
        zoom,
        zoomControl: false,
        attributionControl: true,
        preferCanvas: true,
    });

    if (zoomControl) {
        L.control
            .zoom({
                position: 'bottomright',
                zoomInTitle: 'Zoom in',
                zoomOutTitle: 'Zoom out',
            })
            .addTo(map);
    }

    L.tileLayer(ESRI_STREET, {
        attribution: ESRI_ATTR,
        maxZoom: 19,
    }).addTo(map);

    return map;
}

export { L };
