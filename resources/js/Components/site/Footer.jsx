import { Link, usePage } from '@inertiajs/react';
import Logo from './Logo';

/** Format local Kenyan mobiles like 0742 451 220. */
function formatKenyanPhone(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (digits.length === 10) {
        return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    }
    if (digits.length === 12 && digits.startsWith('254')) {
        const local = `0${digits.slice(3)}`;
        return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
    }
    return String(value ?? '').trim();
}

function InstagramIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <circle
                cx="12"
                cy="12"
                r="3.75"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
            />
            <circle cx="17.25" cy="6.75" r="1" fill="currentColor" />
        </svg>
    );
}

function FacebookIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d="M14 9h3V6h-3c-1.7 0-3 1.3-3 3v2H9v3h2v7h3v-7h2.2l.8-3H14V9z"
                fill="currentColor"
            />
        </svg>
    );
}

function TikTokIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d="M19.6 8.3a6.7 6.7 0 0 1-3.9-1.2v7.1a5.9 5.9 0 1 1-5.1-5.8v2.9a3 3 0 1 0 2.2 2.9V2.5h2.8a6.7 6.7 0 0 0 4 4.2v1.6z"
                fill="currentColor"
            />
        </svg>
    );
}

function YouTubeIcon({ className = '' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                d="M21.6 7.2a2.4 2.4 0 0 0-1.7-1.7C18.3 5.2 12 5.2 12 5.2s-6.3 0-7.9.3A2.4 2.4 0 0 0 2.4 7.2 24 24 0 0 0 2 12a24 24 0 0 0 .4 4.8 2.4 2.4 0 0 0 1.7 1.7c1.6.3 7.9.3 7.9.3s6.3 0 7.9-.3a2.4 2.4 0 0 0 1.7-1.7A24 24 0 0 0 22 12a24 24 0 0 0-.4-4.8zM10 15.2V8.8l5.5 3.2L10 15.2z"
                fill="currentColor"
            />
        </svg>
    );
}

const socialLinks = [
    { label: 'Facebook', href: 'https://facebook.com', Icon: FacebookIcon },
    { label: 'Instagram', href: 'https://instagram.com', Icon: InstagramIcon },
    { label: 'TikTok', href: 'https://www.tiktok.com', Icon: TikTokIcon },
    { label: 'YouTube', href: 'https://youtube.com', Icon: YouTubeIcon },
];

const siteLinks = [
    { label: 'Home', href: '/' },
    { label: 'Explore', href: '/explore', prefetch: true },
    { label: 'Stories', href: '/stories' },
    { label: 'Pricing', href: '/pricing', prefetch: true },
];

const categoryLinks = [
    { label: 'Eat & Drink', href: '/explore?category=eatDrink' },
    { label: 'Stay', href: '/explore?category=stay' },
    { label: 'Things to do', href: '/explore?category=thingsToDo' },
    { label: 'Services', href: '/explore?category=services' },
];

function FooterLink({ href, prefetch = false, children }) {
    return (
        <Link
            href={href}
            prefetch={prefetch || undefined}
            className="text-[15px] text-white/70 transition hover:text-white"
        >
            {children}
        </Link>
    );
}

function FooterHeading({ children }) {
    return (
        <p className="text-[15px] font-semibold text-white">{children}</p>
    );
}

export default function Footer() {
    const year = new Date().getFullYear();
    const { siteContact } = usePage().props;
    const contactPhone = siteContact?.phone || null;
    const contactPhoneAlt = siteContact?.phone_alt || null;
    const contactPhoneLabel = contactPhone
        ? formatKenyanPhone(contactPhone)
        : null;
    const contactPhoneAltLabel = contactPhoneAlt
        ? formatKenyanPhone(contactPhoneAlt)
        : null;
    const contactEmail = siteContact?.email || null;
    const telHref = contactPhone
        ? `tel:${String(contactPhone).replace(/\s+/g, '')}`
        : null;
    const telAltHref = contactPhoneAlt
        ? `tel:${String(contactPhoneAlt).replace(/\s+/g, '')}`
        : null;

    return (
        <footer className="relative z-10 border-t border-white/10 bg-earth-dusk text-white">
            <div className="mx-auto max-w-site px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-12 lg:px-8 lg:pt-14">
                <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)] lg:gap-16 lg:items-start">
                    <div className="max-w-sm">
                        <Logo />
                        <p className="mt-4 text-[15px] leading-relaxed text-white/65">
                            Your living guide to Laikipia’s highland town.
                            Listings, stories, and what’s happening right now.
                        </p>
                        <Link
                            href="/explore"
                            prefetch
                            className="mt-5 inline-flex min-h-11 items-center text-[15px] font-semibold text-mustard transition hover:text-white"
                        >
                            Explore Nanyuki
                        </Link>
                        <div className="mt-6 flex items-center gap-1">
                            {socialLinks.map(({ label, href, Icon }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={label}
                                    className="inline-flex h-11 w-11 items-center justify-center text-white/55 transition hover:text-white"
                                >
                                    <Icon className="h-5 w-5" />
                                </a>
                            ))}
                        </div>
                    </div>

                    <nav
                        aria-label="Footer"
                        className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-10"
                    >
                        <div>
                            <FooterHeading>Explore</FooterHeading>
                            <ul className="mt-3 flex flex-col gap-2.5">
                                {categoryLinks.map((link) => (
                                    <li key={link.href}>
                                        <FooterLink href={link.href}>
                                            {link.label}
                                        </FooterLink>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <FooterHeading>Visit</FooterHeading>
                            <ul className="mt-3 flex flex-col gap-2.5">
                                {siteLinks.map((link) => (
                                    <li key={link.href}>
                                        <FooterLink
                                            href={link.href}
                                            prefetch={link.prefetch}
                                        >
                                            {link.label}
                                        </FooterLink>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <FooterHeading>Contact</FooterHeading>
                            <ul className="mt-3 flex flex-col gap-2.5 text-[15px] text-white/70">
                                <li>Nanyuki, Laikipia, Kenya</li>
                                {contactPhone ? (
                                    <li>
                                        <a
                                            href={telHref}
                                            className="transition hover:text-white"
                                        >
                                            {contactPhoneLabel}
                                        </a>
                                    </li>
                                ) : null}
                                {contactPhoneAlt ? (
                                    <li>
                                        <a
                                            href={telAltHref}
                                            className="transition hover:text-white"
                                        >
                                            {contactPhoneAltLabel}
                                        </a>
                                    </li>
                                ) : null}
                                {contactEmail ? (
                                    <li>
                                        <a
                                            href={`mailto:${contactEmail}`}
                                            className="break-all transition hover:text-white"
                                        >
                                            {contactEmail}
                                        </a>
                                    </li>
                                ) : null}
                            </ul>
                        </div>
                    </nav>
                </div>

                <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-white/50 sm:mt-12 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                        © {year} Nanyuki Now. All rights reserved. Designed by{' '}
                        <a
                            href="https://fraittech.co.ke"
                            target="_blank"
                            rel="noreferrer"
                            className="text-white/70 transition hover:text-white"
                        >
                            Fraittech
                        </a>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <Link
                            href="/terms"
                            className="transition hover:text-white"
                        >
                            Terms
                        </Link>
                        <Link
                            href="/privacy"
                            className="transition hover:text-white"
                        >
                            Privacy
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
