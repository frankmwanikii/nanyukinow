import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, MessageCircle, Phone, Ticket } from '@/Components/site/LucideCompat';

const CTA_TABS = new Set(['overview', 'contact', 'reviews']);

function actionUrl(listing) {
    return (
        listing?.bookingUrl ||
        listing?.enquiryUrl ||
        listing?.onlineStoreUrl ||
        listing?.whatsappCatalogUrl ||
        listing?.ticketUrl ||
        null
    );
}

function compactLabel(label) {
    if (label === 'Check availability') {
        return 'Book';
    }
    if (label === 'Call store') {
        return 'Call';
    }
    if (label === 'Call now') {
        return 'Call';
    }
    if (label === 'Buy tickets') {
        return 'Tickets';
    }
    return label;
}

/**
 * Reveal the conversion bar only after the hero has scrolled away,
 * and only while Overview, Contact info, or Reviews is on screen.
 */
function useStickyCtaVisible(tab) {
    const [heroHidden, setHeroHidden] = useState(false);
    const [relatedInView, setRelatedInView] = useState(false);

    useEffect(() => {
        const sync = () => {
            const hero = document.getElementById('listing-hero');
            const related = document.getElementById('listing-related');
            const heroRect = hero?.getBoundingClientRect();
            const relatedRect = related?.getBoundingClientRect();

            setHeroHidden(!heroRect || heroRect.bottom <= 0);
            // Related cards sitting low on a short tab should not hide the bar.
            // Hide it once those cards become the main thing on screen.
            setRelatedInView(
                Boolean(
                    relatedRect &&
                        relatedRect.bottom > 0 &&
                        relatedRect.top < window.innerHeight * 0.58,
                ),
            );
        };

        sync();
        window.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);

        return () => {
            window.removeEventListener('scroll', sync);
            window.removeEventListener('resize', sync);
        };
    }, [tab]);

    return CTA_TABS.has(tab) && heroHidden && !relatedInView;
}

/**
 * Mobile conversion bar under the site dock. Mirrors ListingHero primary actions.
 */
export default function MobileStickyCta({
    listing,
    secondaryCta,
    onMessage = null,
    tab = 'overview',
}) {
    const visible = useStickyCtaVisible(tab);

    if (!listing || !visible) {
        return null;
    }

    const tel = listing.phone
        ? `tel:${String(listing.phone).replace(/\s+/g, '')}`
        : null;
    const ticketUrl = listing.ticketUrl;
    const bookUrl = actionUrl(listing);
    const showBookCta = Boolean(
        bookUrl && !ticketUrl && secondaryCta !== 'Call store',
    );
    const showCallPrimary = Boolean(tel && !ticketUrl && !showBookCta);
    const showCallSecondary = Boolean(tel && (ticketUrl || showBookCta));

    const primary = ticketUrl
        ? {
              href: ticketUrl,
              external: true,
              label: 'Buy tickets',
              Icon: Ticket,
          }
        : showBookCta
          ? {
                href: bookUrl,
                external: true,
                label: secondaryCta || 'Book now',
                Icon: /wa\.me\//i.test(String(bookUrl))
                    ? MessageCircle
                    : ExternalLink,
            }
          : showCallPrimary
            ? {
                  href: tel,
                  external: false,
                  label:
                      secondaryCta === 'Call store' ? 'Call store' : 'Call now',
                  Icon: Phone,
              }
            : null;

    const secondary = showCallSecondary
        ? { href: tel, label: 'Call', Icon: Phone }
        : null;

    if (!primary && !onMessage) {
        return null;
    }

    const pillShadow = 'shadow-[0_6px_16px_rgba(28,23,18,0.2)]';
    const primaryClass = `nn-press inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-mustard px-2.5 py-2 text-xs font-bold text-olive-950 ${pillShadow}`;
    const sideClass = `nn-press inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-olive-800 px-2.5 py-2 text-xs font-semibold text-white ${pillShadow}`;

    const bar = (
        <div
            data-listing-sticky-cta=""
            className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-[1080] px-3 pb-2 pt-1 lg:hidden"
        >
            <div className="pointer-events-auto mx-auto flex max-w-lg gap-1.5">
                {primary ? (
                    <a
                        href={primary.href}
                        {...(primary.external
                            ? {
                                  target: '_blank',
                                  rel: 'noopener noreferrer',
                              }
                            : {})}
                        className={primaryClass}
                    >
                        <primary.Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            {compactLabel(primary.label)}
                        </span>
                    </a>
                ) : null}
                {secondary ? (
                    <a href={secondary.href} className={sideClass}>
                        <secondary.Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{secondary.label}</span>
                    </a>
                ) : null}
                {onMessage ? (
                    <button
                        type="button"
                        onClick={onMessage}
                        className={
                            primary || secondary
                                ? sideClass
                                : `inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-olive-800 px-2.5 py-2 text-xs font-semibold text-white ${pillShadow}`
                        }
                    >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Message</span>
                    </button>
                ) : null}
            </div>
        </div>
    );

    // Portal to body so page-enter transforms cannot pin this bar mid-page.
    if (typeof document === 'undefined') {
        return bar;
    }

    return createPortal(bar, document.body);
}
