import { Link, usePage } from '@inertiajs/react';
import { useId, useState } from 'react';
import { MailMark, PhoneMark, PinMark } from '@/Components/site/Mark';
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
    { label: 'Merch', href: '/merch' },
    { label: 'Pricing', href: '/pricing', prefetch: true },
];

const categoryLinks = [
    { label: 'Eat & Drink', href: '/explore?category=eatDrink' },
    { label: 'Stay', href: '/explore?category=stay' },
    { label: 'Things to do', href: '/explore?category=thingsToDo' },
    { label: 'Services', href: '/explore?category=services' },
];

function useFooterContact() {
    const { siteContact } = usePage().props;
    const contactPhone = siteContact?.phone || null;
    const contactPhoneAlt = siteContact?.phone_alt || null;
    const contactEmail = siteContact?.email || null;

    return {
        contactPhone,
        contactPhoneAlt,
        contactEmail,
        contactPhoneLabel: contactPhone
            ? formatKenyanPhone(contactPhone)
            : null,
        contactPhoneAltLabel: contactPhoneAlt
            ? formatKenyanPhone(contactPhoneAlt)
            : null,
        telHref: contactPhone
            ? `tel:${String(contactPhone).replace(/\s+/g, '')}`
            : null,
        telAltHref: contactPhoneAlt
            ? `tel:${String(contactPhoneAlt).replace(/\s+/g, '')}`
            : null,
        year: new Date().getFullYear(),
    };
}

function MobileFooterLink({ href, prefetch = false, children }) {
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

function DesktopFooterLink({ href, prefetch = false, children }) {
    return (
        <Link
            href={href}
            prefetch={prefetch || undefined}
            className="text-base text-olive-600 transition hover:text-olive-950"
        >
            {children}
        </Link>
    );
}

function SocialRow({ className, iconClassName }) {
    return (
        <div className={className}>
            {socialLinks.map(({ label, href, Icon }) => (
                <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className={iconClassName}
                >
                    <Icon className="h-5 w-5" />
                </a>
            ))}
        </div>
    );
}

function FooterCaret({ open = false }) {
    return (
        <svg
            viewBox="0 0 12 8"
            className={`h-2.5 w-3 shrink-0 text-white/70 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                open ? 'rotate-180' : ''
            }`}
            aria-hidden
        >
            <path
                d="M1.2 1.4 L6 6.2 L10.8 1.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function MobileFooterAccordion({ id, title, open, onToggle, children }) {
    const panelId = `${id}-panel`;

    return (
        <div className="border-t border-white/10">
            <button
                type="button"
                id={`${id}-trigger`}
                className="flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left text-[15px] font-semibold text-white transition hover:text-mustard"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={onToggle}
            >
                <span>{title}</span>
                <FooterCaret open={open} />
            </button>
            <div
                id={panelId}
                role="region"
                aria-labelledby={`${id}-trigger`}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                    open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
            >
                <div className="min-h-0 overflow-hidden">
                    <div
                        className={`pb-4 transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                            open ? 'opacity-100' : 'opacity-0'
                        }`}
                    >
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

function MobileFooter() {
    const {
        year,
        contactPhone,
        contactPhoneAlt,
        contactEmail,
        contactPhoneLabel,
        contactPhoneAltLabel,
        telHref,
        telAltHref,
    } = useFooterContact();
    const accordionBaseId = useId();
    const [openSection, setOpenSection] = useState(null);

    const toggleSection = (key) => {
        setOpenSection((current) => (current === key ? null : key));
    };

    return (
        <div className="border-t border-white/10 lg:hidden">
            <div className="mx-auto max-w-site px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-12">
                <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                    <Logo className="justify-center" />
                    <p className="mt-4 text-[15px] leading-relaxed text-white/65">
                        Your living guide to Laikipia’s highland town. Listings,
                        stories, and what’s happening right now.
                    </p>
                    <SocialRow
                        className="mt-5 flex items-center justify-center gap-1"
                        iconClassName="inline-flex h-11 w-11 items-center justify-center text-white/55 transition hover:text-white"
                    />
                </div>

                <nav aria-label="Footer" className="mt-8 border-b border-white/10">
                    <MobileFooterAccordion
                        id={`${accordionBaseId}-explore`}
                        title="Explore"
                        open={openSection === 'explore'}
                        onToggle={() => toggleSection('explore')}
                    >
                        <ul className="flex flex-col gap-2.5">
                            {categoryLinks.map((link) => (
                                <li key={link.href}>
                                    <MobileFooterLink href={link.href}>
                                        {link.label}
                                    </MobileFooterLink>
                                </li>
                            ))}
                        </ul>
                    </MobileFooterAccordion>

                    <MobileFooterAccordion
                        id={`${accordionBaseId}-visit`}
                        title="Visit"
                        open={openSection === 'visit'}
                        onToggle={() => toggleSection('visit')}
                    >
                        <ul className="flex flex-col gap-2.5">
                            {siteLinks.map((link) => (
                                <li key={link.href}>
                                    <MobileFooterLink
                                        href={link.href}
                                        prefetch={link.prefetch}
                                    >
                                        {link.label}
                                    </MobileFooterLink>
                                </li>
                            ))}
                        </ul>
                    </MobileFooterAccordion>

                    <MobileFooterAccordion
                        id={`${accordionBaseId}-contact`}
                        title="Contact"
                        open={openSection === 'contact'}
                        onToggle={() => toggleSection('contact')}
                    >
                        <ul className="flex flex-col gap-2.5 text-[15px] text-white/70">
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
                    </MobileFooterAccordion>
                </nav>

                <div className="mt-8 space-y-2 text-center text-[11px] leading-snug text-white/50">
                    <p>Copyright © {year} Nanyuki Now.</p>
                    <p>
                        Designed by{' '}
                        <a
                            href="https://fraittech.co.ke"
                            target="_blank"
                            rel="noreferrer"
                            className="text-white/70 transition hover:text-white"
                        >
                            Fraittech
                        </a>
                    </p>
                    <p>
                        Icons by{' '}
                        <a
                            href="https://www.flaticon.com/authors/dave-gandy"
                            title="Dave Gandy"
                            target="_blank"
                            rel="noreferrer"
                            className="text-white/70 transition hover:text-white"
                        >
                            Dave Gandy
                        </a>{' '}
                        from{' '}
                        <a
                            href="https://www.flaticon.com/"
                            title="Flaticon"
                            target="_blank"
                            rel="noreferrer"
                            className="text-white/70 transition hover:text-white"
                        >
                            www.flaticon.com
                        </a>
                    </p>
                    <div className="flex items-center justify-center gap-x-1.5">
                        <Link
                            href="/terms"
                            className="transition hover:text-white"
                        >
                            Terms
                        </Link>
                        <span
                            className="h-3 w-px shrink-0 bg-white/25"
                            aria-hidden="true"
                        />
                        <Link
                            href="/privacy"
                            className="transition hover:text-white"
                        >
                            Privacy
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

function DesktopFooter() {
    const {
        year,
        contactPhone,
        contactPhoneAlt,
        contactEmail,
        contactPhoneLabel,
        contactPhoneAltLabel,
        telHref,
        telAltHref,
    } = useFooterContact();

    return (
        <div className="hidden lg:block">
            <div className="relative overflow-hidden px-4 py-14 sm:px-6 sm:py-16 lg:py-20">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.04] blur-3xl"
                />
                <div className="relative mx-auto max-w-2xl text-center">
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                        Looking for something in town?
                    </h2>
                    <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-white/65 sm:text-lg">
                        Browse places to eat, stay, and explore around Nanyuki,
                        updated as the day goes.
                    </p>
                    <Link
                        href="/explore"
                        prefetch
                        className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-mustard px-8 text-base font-semibold text-olive-950 transition hover:bg-white"
                    >
                        Explore Nanyuki
                    </Link>
                </div>
            </div>

            <div className="px-3 pb-3 sm:px-5 sm:pb-5 lg:px-6 lg:pb-6">
                <div className="relative mx-auto max-w-site overflow-hidden rounded-2xl bg-[#f3f1ea] text-olive-950 shadow-[0_1px_0_rgba(255,255,255,0.06)_inset]">
                    <div className="relative z-10 grid gap-10 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] lg:gap-14 lg:px-10 lg:py-14">
                        <div className="space-y-5">
                            <Logo tone="onLight" />
                            <p className="max-w-sm text-base leading-relaxed text-olive-600">
                                Your living guide to Laikipia’s highland town.
                                Listings, stories, and what’s happening right
                                now.
                            </p>
                            <SocialRow
                                className="flex items-center gap-1"
                                iconClassName="inline-flex h-11 w-11 items-center justify-center text-olive-500 transition hover:text-olive-950"
                            />
                        </div>

                        <nav
                            aria-label="Footer"
                            className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-10"
                        >
                            <div>
                                <p className="text-base font-semibold text-olive-950">
                                    Explore
                                </p>
                                <ul className="mt-4 flex flex-col gap-3">
                                    {categoryLinks.map((link) => (
                                        <li key={link.href}>
                                            <DesktopFooterLink href={link.href}>
                                                {link.label}
                                            </DesktopFooterLink>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <p className="text-base font-semibold text-olive-950">
                                    Visit
                                </p>
                                <ul className="mt-4 flex flex-col gap-3">
                                    {siteLinks.map((link) => (
                                        <li key={link.href}>
                                            <DesktopFooterLink
                                                href={link.href}
                                                prefetch={link.prefetch}
                                            >
                                                {link.label}
                                            </DesktopFooterLink>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="col-span-2 sm:col-span-1">
                                <p className="text-base font-semibold text-olive-950">
                                    Contact
                                </p>
                                <ul className="mt-4 flex flex-col gap-3 text-base text-olive-600">
                                    <li className="flex items-start gap-2.5">
                                        <PinMark className="mt-0.5 h-4 w-4 shrink-0 text-olive-500" />
                                        <span>Nanyuki, Laikipia, Kenya</span>
                                    </li>
                                    {contactPhone ? (
                                        <li className="flex items-start gap-2.5">
                                            <PhoneMark className="mt-0.5 h-4 w-4 shrink-0 text-olive-500" />
                                            <a
                                                href={telHref}
                                                className="transition hover:text-olive-950"
                                            >
                                                {contactPhoneLabel}
                                            </a>
                                        </li>
                                    ) : null}
                                    {contactPhoneAlt ? (
                                        <li className="flex items-start gap-2.5">
                                            <PhoneMark className="mt-0.5 h-4 w-4 shrink-0 text-olive-500" />
                                            <a
                                                href={telAltHref}
                                                className="transition hover:text-olive-950"
                                            >
                                                {contactPhoneAltLabel}
                                            </a>
                                        </li>
                                    ) : null}
                                    {contactEmail ? (
                                        <li className="flex items-start gap-2.5">
                                            <MailMark className="mt-0.5 h-4 w-4 shrink-0 text-olive-500" />
                                            <a
                                                href={`mailto:${contactEmail}`}
                                                className="break-all transition hover:text-olive-950"
                                            >
                                                {contactEmail}
                                            </a>
                                        </li>
                                    ) : null}
                                </ul>
                            </div>
                        </nav>
                    </div>

                    <div className="relative z-10 flex flex-col gap-3 border-t border-olive-900/8 px-5 py-5 text-[15px] text-olive-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
                        <p>
                            © {year} Nanyuki Now. All rights reserved. Designed
                            by{' '}
                            <a
                                href="https://fraittech.co.ke"
                                target="_blank"
                                rel="noreferrer"
                                className="text-olive-700 transition hover:text-olive-950"
                            >
                                Fraittech
                            </a>
                            . Icons by{' '}
                            <a
                                href="https://www.flaticon.com/authors/dave-gandy"
                                title="Dave Gandy"
                                target="_blank"
                                rel="noreferrer"
                                className="text-olive-700 transition hover:text-olive-950"
                            >
                                Dave Gandy
                            </a>{' '}
                            from{' '}
                            <a
                                href="https://www.flaticon.com/"
                                title="Flaticon"
                                target="_blank"
                                rel="noreferrer"
                                className="text-olive-700 transition hover:text-olive-950"
                            >
                                www.flaticon.com
                            </a>
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <Link
                                href="/terms"
                                className="transition hover:text-olive-950"
                            >
                                Terms of Service
                            </Link>
                            <span
                                className="h-3.5 w-px bg-olive-900/20"
                                aria-hidden="true"
                            />
                            <Link
                                href="/privacy"
                                className="transition hover:text-olive-950"
                            >
                                Privacy Policy
                            </Link>
                        </div>
                    </div>

                    <p
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-6 left-0 right-0 select-none overflow-hidden text-center font-display text-[clamp(4.5rem,18vw,11rem)] font-semibold leading-none text-olive-950/[0.04]"
                    >
                        Nanyuki
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function Footer() {
    return (
        <footer className="relative z-10 bg-earth-dusk text-white">
            <MobileFooter />
            <DesktopFooter />
        </footer>
    );
}
