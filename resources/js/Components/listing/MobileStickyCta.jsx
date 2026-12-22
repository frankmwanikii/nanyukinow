import { ExternalLink, MessageCircle, Phone, Ticket } from '@/Components/site/LucideCompat';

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

/**
 * Mobile conversion bar under the site dock. Mirrors ListingHero primary actions.
 */
export default function MobileStickyCta({
    listing,
    secondaryCta,
    onMessage = null,
}) {
    if (!listing) {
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

    const pillShadow = 'shadow-[0_8px_20px_rgba(28,23,18,0.22)]';
    const primaryClass = `inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-2 rounded-full bg-mustard px-3 py-3 text-sm font-bold text-olive-950 ${pillShadow}`;
    const secondaryClass = `inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-olive-800 px-3 py-3 text-sm font-semibold text-white ${pillShadow}`;
    const stackSecondary = Boolean(primary && (secondary || onMessage));

    return (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-[1080] px-3 pb-2 pt-1 lg:hidden">
            <div
                className={`pointer-events-auto mx-auto max-w-lg ${
                    stackSecondary ? 'flex flex-col gap-2' : 'flex gap-2'
                }`}
            >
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
                        <primary.Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{primary.label}</span>
                    </a>
                ) : null}
                {secondary || onMessage ? (
                    <div className="flex min-w-0 gap-2">
                        {secondary ? (
                            <a
                                href={secondary.href}
                                className={secondaryClass}
                            >
                                <secondary.Icon className="h-4 w-4 shrink-0" />
                                <span className="truncate">
                                    {secondary.label}
                                </span>
                            </a>
                        ) : null}
                        {onMessage ? (
                            <button
                                type="button"
                                onClick={onMessage}
                                className={
                                    primary || secondary
                                        ? secondaryClass
                                        : `inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-olive-800 px-3 py-3 text-sm font-semibold text-white ${pillShadow}`
                                }
                            >
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                <span className="truncate">Message</span>
                            </button>
                        ) : null}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
