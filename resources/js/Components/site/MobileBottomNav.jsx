import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CloseButton from '@/Components/site/CloseButton';
import {
    HomeMark,
    MapMark,
    NyukiMark,
    PlusMark,
    SearchMark,
} from '@/Components/site/Mark';
import { explorePath } from '@/data/categories';
import FlippingSearchHint, { FLIP_WORDS } from './FlippingSearchHint';
import SearchSuggestions from './SearchSuggestions';

const ICON = 'h-6 w-6';
const ICON_WELL = 'flex h-8 w-full items-center justify-center';

/** Olive bar silhouette with a center scoop for the floating Add button. */
function NavBarShell() {
    return (
        <svg
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(3.75rem+env(safe-area-inset-bottom,0px))] w-full drop-shadow-[0_-8px_24px_rgba(28,23,18,0.16)] sm:h-[calc(4rem+env(safe-area-inset-bottom,0px))]"
            viewBox="0 0 400 80"
            preserveAspectRatio="none"
            aria-hidden
        >
            <path
                fill="#4f5a3e"
                d="M0 18
                   H148
                   C158 18 164 18 170 28
                   C178 48 188 56 200 56
                   C212 56 222 48 230 28
                   C236 18 242 18 252 18
                   H400
                   V80
                   H0
                   Z"
            />
        </svg>
    );
}

function ActiveIndicator() {
    return (
        <span
            className="absolute left-1/2 top-0 h-0.5 w-5 -translate-x-1/2 rounded-full bg-mustard"
            aria-hidden
        />
    );
}

export default function MobileBottomNav() {
    const page = usePage();
    const { auth } = page.props;
    const user = auth?.user;
    const path =
        typeof page?.url === 'string' ? page.url.split('?')[0] : '/';
    const [flipIndex, setFlipIndex] = useState(0);
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [suggestionsOpen, setSuggestionsOpen] = useState(false);
    const searchFormRef = useRef(null);
    const searchPanelRef = useRef(null);
    const suggestionsRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const id = window.setInterval(() => {
            setFlipIndex((i) => (i + 1) % FLIP_WORDS.length);
        }, 2200);
        return () => window.clearInterval(id);
    }, []);

    const flipWord = FLIP_WORDS[flipIndex];
    const searchActive = searchOpen;

    const closeSearch = () => {
        setSearchOpen(false);
        setSuggestionsOpen(false);
    };

    const openSearch = () => {
        setSearchOpen(true);
        setSuggestionsOpen(true);
    };

    useEffect(() => {
        const onOpen = () => openSearch();
        window.addEventListener('nn:open-mobile-search', onOpen);
        return () =>
            window.removeEventListener('nn:open-mobile-search', onOpen);
    }, []);

    useEffect(() => {
        if (!searchOpen) return undefined;

        const focusTimer = window.setTimeout(() => {
            inputRef.current?.focus();
        }, 40);

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKey = (e) => {
            if (e.key === 'Escape') closeSearch();
        };
        document.addEventListener('keydown', onKey);

        return () => {
            window.clearTimeout(focusTimer);
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', onKey);
        };
    }, [searchOpen]);

    const submitSearch = (e) => {
        e.preventDefault();
        const q = query.trim();
        closeSearch();
        router.get('/explore', q ? { q } : {}, { preserveState: false });
    };

    const addHref = user
        ? route('account.listings.create')
        : route('register');
    const addActive =
        path.startsWith('/account/listings') || path.startsWith('/register');
    const homeActive = (path === '/' || path === '') && !searchActive;
    const exploreActive = path.startsWith('/explore') && !searchActive;
    const nyukiActive = path.startsWith('/nyuki');

    const itemClass = (active) =>
        `relative flex min-h-11 w-full flex-col items-center justify-center gap-0.5 px-1 py-1 text-[11px] font-medium leading-none tracking-[0.02em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#4f5a3e] ${
            active ? 'text-mustard' : 'text-white/70 hover:text-white'
        }`;

    const searchOverlay =
        typeof document !== 'undefined' && searchOpen ? (
            <>
                <button
                    key="mobile-search-backdrop"
                    type="button"
                    className="fixed inset-0 z-[1096] bg-black/45 backdrop-blur-[1px] lg:hidden"
                    aria-label="Close search"
                    onClick={closeSearch}
                />
                <div
                    key="mobile-search-panel"
                    ref={searchPanelRef}
                    className="fixed inset-x-0 top-[4.25rem] z-[1098] border-b border-white/10 bg-[#4f5a3e]/98 px-3 pb-3.5 pt-3 shadow-lg backdrop-blur-md sm:top-[4.75rem] sm:px-5 sm:pb-4 sm:pt-3.5 lg:hidden"
                    role="search"
                >
                    <form
                        ref={searchFormRef}
                        onSubmit={submitSearch}
                        className="relative mx-auto flex max-w-site items-center"
                    >
                        <SearchMark className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-white/75" />
                        <FlippingSearchHint
                            visible={!query.trim() && !suggestionsOpen}
                            className="left-10"
                        />
                        <input
                            ref={inputRef}
                            type="search"
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setSuggestionsOpen(true);
                            }}
                            onFocus={() => setSuggestionsOpen(true)}
                            placeholder={
                                query.trim() || suggestionsOpen
                                    ? 'What are you looking for?'
                                    : ''
                            }
                            aria-label="Search"
                            aria-expanded={suggestionsOpen}
                            aria-controls="mobile-nav-search-suggestions"
                            autoComplete="off"
                            className="site-nav-search w-full rounded-full border-0 bg-white/10 py-2.5 pl-10 pr-12 text-[15px] text-white placeholder:text-white/65 ring-1 ring-white/20 focus:outline-none focus:ring-2 focus:ring-mustard"
                        />
                        <CloseButton
                            onClick={closeSearch}
                            size="sm"
                            tone="onDark"
                            label="Close search"
                            className="absolute right-2 z-10 rounded-full"
                        />
                    </form>

                    {suggestionsOpen ? (
                        <SearchSuggestions
                            query={query}
                            onSelect={closeSearch}
                            anchorRef={searchFormRef}
                            headerRef={searchPanelRef}
                            panelRef={suggestionsRef}
                            id="mobile-nav-search-suggestions"
                        />
                    ) : null}
                </div>
            </>
        ) : null;

    return (
        <>
            {typeof document !== 'undefined'
                ? createPortal(searchOverlay, document.body)
                : null}

            <nav
                className="pointer-events-none fixed inset-x-0 bottom-0 z-[1095] lg:hidden"
                aria-label="Mobile toolbar"
            >
                <div className="relative mx-auto h-[calc(3.75rem+env(safe-area-inset-bottom,0px))] max-w-lg sm:h-[calc(4rem+env(safe-area-inset-bottom,0px))]">
                    <NavBarShell />

                    <ul className="pointer-events-auto relative z-10 grid h-[3.75rem] grid-cols-5 px-1 pt-2 sm:h-16 sm:pt-2.5">
                        <li className="min-w-0">
                            <Link
                                href={route('home')}
                                prefetch
                                className={itemClass(homeActive)}
                                aria-current={
                                    homeActive ? 'page' : undefined
                                }
                            >
                                {homeActive ? <ActiveIndicator /> : null}
                                <span className={ICON_WELL}>
                                    <HomeMark className={ICON} />
                                </span>
                                <span className="truncate">Home</span>
                            </Link>
                        </li>

                        <li className="min-w-0">
                            <button
                                type="button"
                                onClick={openSearch}
                                className={itemClass(searchActive)}
                                aria-label={`Search ${flipWord}`}
                                aria-expanded={searchOpen}
                                aria-controls="mobile-nav-search-suggestions"
                            >
                                {searchActive ? <ActiveIndicator /> : null}
                                <span className={ICON_WELL}>
                                    <SearchMark className={ICON} />
                                </span>
                                <span className="relative block h-[1em] w-full max-w-[4.5rem] overflow-hidden text-center">
                                    <span
                                        key={flipWord}
                                        className="absolute inset-x-0 top-0 animate-[nn-flip-in_320ms_ease-out] truncate"
                                    >
                                        {flipWord}
                                    </span>
                                    <span className="invisible" aria-hidden>
                                        Restaurants
                                    </span>
                                </span>
                            </button>
                        </li>

                        {/* Center spacer — Add floats above the scoop */}
                        <li className="min-w-0" aria-hidden />

                        <li className="min-w-0">
                            <Link
                                href={explorePath()}
                                prefetch
                                className={itemClass(exploreActive)}
                                aria-current={
                                    exploreActive ? 'page' : undefined
                                }
                            >
                                {exploreActive ? <ActiveIndicator /> : null}
                                <span className={ICON_WELL}>
                                    <MapMark className={ICON} />
                                </span>
                                <span className="truncate">Explore</span>
                            </Link>
                        </li>

                        <li className="min-w-0">
                            <Link
                                href={route('nyuki')}
                                prefetch
                                className={itemClass(nyukiActive)}
                                aria-current={
                                    nyukiActive ? 'page' : undefined
                                }
                            >
                                {nyukiActive ? <ActiveIndicator /> : null}
                                <span className={ICON_WELL}>
                                    <NyukiMark className="h-7 w-7" />
                                </span>
                                <span className="truncate">Nyuki AI</span>
                            </Link>
                        </li>
                    </ul>

                    <Link
                        href={addHref}
                        className={`pointer-events-auto absolute left-1/2 top-[0.7rem] z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-mustard text-olive-950 shadow-[0_10px_22px_rgba(28,23,18,0.32)] ring-[5px] ring-[#f3f1ec] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mustard focus-visible:ring-offset-2 focus-visible:ring-offset-[#4f5a3e] sm:top-[0.85rem] ${
                            addActive ? 'brightness-105' : ''
                        }`}
                        aria-label="Add listing"
                        aria-current={addActive ? 'page' : undefined}
                    >
                        <PlusMark className="h-6 w-6" />
                    </Link>
                </div>
            </nav>
        </>
    );
}
