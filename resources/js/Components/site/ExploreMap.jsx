import { Link } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CloseMark } from '@/Components/site/Mark';
import {
    GOOGLE_MAPS_AUTH_HELP,
    getMapsApiKey,
    loadGoogleMaps,
    onGoogleMapsAuthFailure,
} from '@/utils/googleMaps';
import {
    L,
    NANYUKI,
    createOsmMap,
    leafletPinIcon,
} from '@/utils/leafletMaps';
import {
    EXPLORE_MAP_STYLES,
    googleMapPinIcon,
    isExploreCoordinate,
} from '@/utils/mapPin';
import { useMapProvider, useMapsApiKey } from '@/utils/mapProvider';

/**
 * Explore map — Google Maps or OpenStreetMap (Leaflet).
 * Pattern: full canvas + floating chrome + selection sheet (Airbnb / Maps sheets).
 */

function MapChrome({
    pointsCount,
    onClose,
    onRecenter,
    onZoomIn,
    onZoomOut,
    liftControls = false,
}) {
    return (
        <>
            <div className="pointer-events-none absolute left-3 top-3 z-[400] flex max-w-[min(100%-6.5rem,16rem)] items-center gap-2">
                <span className="pointer-events-auto rounded-full border border-olive-900/10 bg-white/90 px-3 py-1.5 text-xs font-semibold text-olive-900 shadow-[0_8px_24px_-12px_rgba(28,23,18,0.45)] backdrop-blur-md">
                    {pointsCount} {pointsCount === 1 ? 'place' : 'places'}
                </span>
            </div>

            <div className="absolute right-3 top-3 z-[400] flex flex-col items-end gap-2">
                {onClose ? (
                    <button
                        type="button"
                        onClick={onClose}
                        className="nn-press flex h-10 w-10 items-center justify-center rounded-full border border-olive-900/10 bg-white/90 text-olive-900 shadow-[0_8px_24px_-12px_rgba(28,23,18,0.45)] backdrop-blur-md hover:bg-mustard"
                        aria-label="Close map"
                    >
                        <CloseMark className="h-4 w-4" />
                    </button>
                ) : null}
            </div>

            <div
                className={`absolute right-3 z-[1100] flex flex-col gap-2 transition-[bottom] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    liftControls
                        ? 'bottom-[calc(13.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-[9.5rem]'
                        : 'bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4'
                }`}
            >
                <div className="overflow-hidden rounded-2xl border border-olive-900/10 bg-white/90 shadow-[0_10px_28px_-14px_rgba(28,23,18,0.5)] backdrop-blur-md">
                    <button
                        type="button"
                        onClick={onZoomIn}
                        className="nn-press flex h-10 w-10 items-center justify-center text-lg font-semibold text-olive-900 hover:bg-mustard/80"
                        aria-label="Zoom in"
                    >
                        +
                    </button>
                    <div className="h-px bg-olive-900/10" />
                    <button
                        type="button"
                        onClick={onZoomOut}
                        className="nn-press flex h-10 w-10 items-center justify-center text-lg font-semibold text-olive-900 hover:bg-mustard/80"
                        aria-label="Zoom out"
                    >
                        −
                    </button>
                </div>
                {onRecenter ? (
                    <button
                        type="button"
                        onClick={onRecenter}
                        className="nn-press flex h-10 w-10 items-center justify-center rounded-2xl border border-olive-900/10 bg-white/90 text-olive-900 shadow-[0_10px_28px_-14px_rgba(28,23,18,0.5)] backdrop-blur-md hover:bg-mustard"
                        aria-label="Recenter on Nanyuki"
                        title="Recenter on Nanyuki"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            aria-hidden="true"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="3" />
                            <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21" />
                        </svg>
                    </button>
                ) : null}
            </div>
        </>
    );
}

function MapSelectionCard({ listing, onDismiss, dockPad = true }) {
    if (!listing) {
        return null;
    }

    const href = listing.slug ? route('listings.show', listing.slug) : null;
    const image = listing.image || listing.cover || listing.logo || null;
    const meta = [listing.category, listing.location || listing.area]
        .filter(Boolean)
        .join(' · ');

    const body = (
        <>
            <div className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-olive-100 sm:h-20 sm:w-20">
                {image ? (
                    <img
                        src={image}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                    />
                ) : (
                    <div className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-olive-500">
                        Map
                    </div>
                )}
            </div>
            <div className="min-w-0 flex-1 py-0.5 pr-1">
                <p className="truncate font-display text-[15px] font-semibold leading-snug text-earth-dusk sm:text-base">
                    {listing.title}
                </p>
                {meta ? (
                    <p className="mt-0.5 truncate text-xs text-olive-600 sm:text-sm">
                        {meta}
                    </p>
                ) : null}
                {href ? (
                    <span className="mt-1.5 inline-flex text-xs font-semibold text-olive-800 underline decoration-olive-300 underline-offset-2">
                        View listing
                    </span>
                ) : null}
            </div>
        </>
    );

    return (
        <div
            className={`pointer-events-none absolute inset-x-3 z-[1100] ${
                dockPad
                    ? 'bottom-[calc(6.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4'
                    : 'bottom-4'
            }`}
        >
            <div className="pointer-events-auto relative overflow-hidden rounded-2xl border border-olive-900/10 bg-white/95 shadow-[0_18px_40px_-18px_rgba(28,23,18,0.55)] backdrop-blur-md motion-safe:animate-[nn-sheet-in_340ms_cubic-bezier(0.22,1,0.36,1)]">
                <button
                    type="button"
                    onClick={onDismiss}
                    className="nn-press absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-olive-50 text-olive-800 hover:bg-mustard"
                    aria-label="Dismiss selection"
                >
                    <CloseMark className="h-3.5 w-3.5" />
                </button>
                {href ? (
                    <Link
                        href={href}
                        prefetch
                        className="flex items-stretch gap-3 p-2.5 pr-11 sm:gap-3.5 sm:p-3"
                    >
                        {body}
                    </Link>
                ) : (
                    <div className="flex items-stretch gap-3 p-2.5 pr-11 sm:gap-3.5 sm:p-3">
                        {body}
                    </div>
                )}
            </div>
        </div>
    );
}

function hasMapPoint(item) {
    const lat = Number(item?.lat ?? item?.latitude);
    const lng = Number(item?.lng ?? item?.longitude);
    return isExploreCoordinate(lat, lng);
}

function toPoint(item) {
    return {
        id: item.id,
        title: item.title,
        lat: Number(item.lat ?? item.latitude),
        lng: Number(item.lng ?? item.longitude),
        slug: item.slug || null,
        image: item.image || item.cover || item.logo || null,
        category: item.category || item.subcategory || null,
        location: item.location || item.area || item.city || null,
        rating: item.rating ?? null,
        isOpen: item.isOpen ?? null,
    };
}

function fitPadding(hasSelection) {
    return {
        top: 56,
        right: 56,
        bottom: hasSelection ? 200 : 72,
        left: 56,
    };
}

function GoogleExploreMap({
    points,
    activeId,
    onSelect,
    onDismissSelection,
    visible,
    onClose,
    className,
}) {
    const sharedMapsKey = useMapsApiKey();
    const googleKey = getMapsApiKey(sharedMapsKey);
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markersRef = useRef(new Map());
    const onSelectRef = useRef(onSelect);
    const [authError, setAuthError] = useState(null);
    const [mapReady, setMapReady] = useState(false);
    onSelectRef.current = onSelect;

    const activeListing = useMemo(
        () => points.find((p) => String(p.id) === String(activeId)) || null,
        [points, activeId],
    );

    useEffect(() => {
        if (!visible || !googleKey) {
            setMapReady(false);
            return undefined;
        }

        let cancelled = false;
        setAuthError(null);
        setMapReady(false);

        const stopAuthWatch = onGoogleMapsAuthFailure(() => {
            if (!cancelled) {
                setAuthError(GOOGLE_MAPS_AUTH_HELP);
            }
        });

        loadGoogleMaps(googleKey, { libraries: [] })
            .then((maps) => {
                if (cancelled || !containerRef.current) return;

                if (!mapRef.current) {
                    mapRef.current = new maps.Map(containerRef.current, {
                        center: NANYUKI,
                        zoom: 13,
                        mapTypeControl: false,
                        streetViewControl: false,
                        fullscreenControl: false,
                        zoomControl: false,
                        clickableIcons: false,
                        gestureHandling: 'greedy',
                        styles: EXPLORE_MAP_STYLES,
                        backgroundColor: '#ebe6dc',
                    });
                }

                window.setTimeout(() => {
                    if (!cancelled && mapRef.current) {
                        maps.event.trigger(mapRef.current, 'resize');
                    }
                }, 320);

                if (!cancelled) {
                    setMapReady(true);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setAuthError(GOOGLE_MAPS_AUTH_HELP);
                    setMapReady(false);
                }
            });

        return () => {
            cancelled = true;
            stopAuthWatch();
            markersRef.current.forEach((marker) => marker.setMap(null));
            markersRef.current.clear();
            mapRef.current = null;
            setMapReady(false);
        };
    }, [visible, googleKey]);

    useEffect(() => {
        if (!visible || !googleKey || !mapReady) return;
        const map = mapRef.current;
        const maps = typeof window !== 'undefined' ? window.google?.maps : null;
        if (!map || !maps) return;

        markersRef.current.forEach((marker) => marker.setMap(null));
        markersRef.current.clear();

        const bounds = new maps.LatLngBounds();
        let count = 0;

        points.forEach((item) => {
            const active = String(item.id) === String(activeId);
            const position = { lat: item.lat, lng: item.lng };
            const marker = new maps.Marker({
                map,
                position,
                title: item.title,
                icon: googleMapPinIcon(maps, {
                    explore: true,
                    active,
                    title: item.title,
                }),
                optimized: false,
                zIndex: active ? 1000 : 1,
            });

            marker.addListener('click', () => {
                onSelectRef.current?.(item.id);
            });

            markersRef.current.set(String(item.id), marker);
            bounds.extend(position);
            count += 1;
        });

        // Fit only when the result set changes, not on every pin tap.
        const pad = fitPadding(false);
        if (count > 1) {
            map.fitBounds(bounds, pad);
            const z = map.getZoom();
            if (typeof z === 'number' && z < 11) {
                map.setZoom(11);
            }
        } else if (count === 1) {
            map.setCenter({ lat: points[0].lat, lng: points[0].lng });
            map.setZoom(14);
        } else {
            map.setCenter(NANYUKI);
            map.setZoom(13);
        }

        maps.event.trigger(map, 'resize');
        // activeId intentionally omitted: icon refresh happens in the next effect.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [points, visible, googleKey, mapReady]);

    useEffect(() => {
        if (!visible || !mapReady || !googleKey) return;
        const maps = typeof window !== 'undefined' ? window.google?.maps : null;
        if (!maps) return;

        markersRef.current.forEach((marker, id) => {
            const item = points.find((p) => String(p.id) === String(id));
            if (!item) return;
            const active = String(id) === String(activeId);
            marker.setIcon(
                googleMapPinIcon(maps, {
                    explore: true,
                    active,
                    title: item.title,
                }),
            );
            marker.setZIndex(active ? 1000 : 1);
        });

        if (!activeId || !mapRef.current) return;
        const marker = markersRef.current.get(String(activeId));
        if (!marker) return;
        const position = marker.getPosition();
        if (position) {
            mapRef.current.panTo(position);
            mapRef.current.panBy(0, 56);
        }
    }, [activeId, visible, mapReady, googleKey, points]);

    const zoomBy = (delta) => {
        const map = mapRef.current;
        if (!map) return;
        const next = (map.getZoom() || 13) + delta;
        map.setZoom(Math.max(3, Math.min(19, next)));
    };

    const recenter = () => {
        const map = mapRef.current;
        const maps = typeof window !== 'undefined' ? window.google?.maps : null;
        if (!map || !maps) return;

        if (points.length > 1) {
            const bounds = new maps.LatLngBounds();
            points.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
            map.fitBounds(bounds, fitPadding(Boolean(activeId)));
            return;
        }

        map.setCenter(NANYUKI);
        map.setZoom(13);
    };

    return (
        <div
            className={`nn-explore-map relative z-0 h-full min-h-[280px] isolate overflow-hidden bg-[#ebe6dc] ${className}`}
        >
            {googleKey ? (
                <div ref={containerRef} className="absolute inset-0 z-0" />
            ) : (
                <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-olive-600">
                    Google Maps API key required
                </div>
            )}
            {authError ? (
                <div className="absolute inset-x-3 bottom-3 z-[500] rounded-md bg-white/95 px-3 py-2 text-xs text-rose-700 shadow-soft sm:text-sm">
                    {authError}
                </div>
            ) : null}
            <MapChrome
                pointsCount={points.length}
                onClose={onClose}
                onRecenter={recenter}
                onZoomIn={() => zoomBy(1)}
                onZoomOut={() => zoomBy(-1)}
                liftControls={Boolean(activeListing)}
            />
            <MapSelectionCard
                listing={activeListing}
                onDismiss={onDismissSelection}
            />
        </div>
    );
}

function LeafletExploreMap({
    points,
    activeId,
    onSelect,
    onDismissSelection,
    visible,
    onClose,
    className,
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const layerRef = useRef(null);
    const onSelectRef = useRef(onSelect);
    const [mapReady, setMapReady] = useState(false);
    onSelectRef.current = onSelect;

    const activeListing = useMemo(
        () => points.find((p) => String(p.id) === String(activeId)) || null,
        [points, activeId],
    );

    useEffect(() => {
        if (!visible || !containerRef.current || mapRef.current) {
            return undefined;
        }

        const map = createOsmMap(containerRef.current, {
            center: NANYUKI,
            zoom: 13,
            zoomControl: false,
        });
        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);
        setMapReady(true);

        const resizeTimer = window.setTimeout(() => {
            map.invalidateSize();
        }, 320);

        return () => {
            window.clearTimeout(resizeTimer);
            map.remove();
            mapRef.current = null;
            layerRef.current = null;
            setMapReady(false);
        };
    }, [visible]);

    useEffect(() => {
        if (!visible || !mapReady) return;
        const map = mapRef.current;
        const layer = layerRef.current;
        if (!map || !layer) return;

        layer.clearLayers();
        const bounds = [];

        points.forEach((item) => {
            const active = String(item.id) === String(activeId);
            const marker = L.marker([item.lat, item.lng], {
                icon: leafletPinIcon({
                    explore: true,
                    active,
                    title: item.title,
                }),
                title: item.title || '',
                zIndexOffset: active ? 1000 : 0,
            });

            marker.on('click', () => onSelectRef.current?.(item.id));
            layer.addLayer(marker);
            bounds.push([item.lat, item.lng]);
        });

        const pad = fitPadding(false);
        if (bounds.length > 1) {
            map.fitBounds(bounds, {
                paddingTopLeft: [pad.left, pad.top],
                paddingBottomRight: [pad.right, pad.bottom],
                maxZoom: 14,
            });
        } else if (bounds.length === 1) {
            map.setView(bounds[0], 14);
        } else {
            map.setView([NANYUKI.lat, NANYUKI.lng], 13);
        }

        requestAnimationFrame(() => map.invalidateSize());
        // activeId omitted: selection styling is refreshed when points rebuild; pan below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [points, visible, mapReady]);

    useEffect(() => {
        if (!visible || !mapReady || !mapRef.current || !layerRef.current) return;

        layerRef.current.eachLayer((marker) => {
            const id = points.find(
                (p) =>
                    marker.getLatLng?.().lat === p.lat &&
                    marker.getLatLng?.().lng === p.lng,
            )?.id;
            if (id == null) return;
            const item = points.find((p) => String(p.id) === String(id));
            if (!item) return;
            const active = String(id) === String(activeId);
            marker.setIcon(
                leafletPinIcon({
                    explore: true,
                    active,
                    title: item.title,
                }),
            );
            marker.setZIndexOffset(active ? 1000 : 0);
        });

        if (!activeId) return;
        const point = points.find((p) => String(p.id) === String(activeId));
        if (point) {
            mapRef.current.panTo([point.lat, point.lng]);
        }
    }, [activeId, visible, points, mapReady]);

    const zoomBy = (delta) => {
        const map = mapRef.current;
        if (!map) return;
        map.setZoom(Math.max(3, Math.min(19, map.getZoom() + delta)));
    };

    const recenter = () => {
        const map = mapRef.current;
        if (!map) return;
        if (points.length > 1) {
            const pad = fitPadding(Boolean(activeId));
            map.fitBounds(
                points.map((p) => [p.lat, p.lng]),
                {
                    paddingTopLeft: [pad.left, pad.top],
                    paddingBottomRight: [pad.right, pad.bottom],
                },
            );
            return;
        }
        map.setView([NANYUKI.lat, NANYUKI.lng], 13);
    };

    return (
        <div
            className={`nn-explore-map relative z-0 h-full min-h-[280px] isolate overflow-hidden bg-[#ebe6dc] ${className}`}
        >
            <div ref={containerRef} className="absolute inset-0 z-0" />
            <MapChrome
                pointsCount={points.length}
                onClose={onClose}
                onRecenter={recenter}
                onZoomIn={() => zoomBy(1)}
                onZoomOut={() => zoomBy(-1)}
                liftControls={Boolean(activeListing)}
            />
            <MapSelectionCard
                listing={activeListing}
                onDismiss={onDismissSelection}
            />
        </div>
    );
}

export default function ExploreMap({
    listings = [],
    activeId = null,
    onSelect,
    onDismissSelection,
    visible = true,
    onClose,
    className = '',
}) {
    const provider = useMapProvider();

    const points = useMemo(
        () => listings.filter(hasMapPoint).map(toPoint),
        [listings],
    );

    if (!visible) return null;

    const shared = {
        points,
        activeId,
        onSelect,
        onDismissSelection,
        visible,
        onClose,
        className,
    };

    if (provider === 'leaflet') {
        return <LeafletExploreMap {...shared} />;
    }

    return <GoogleExploreMap {...shared} />;
}
