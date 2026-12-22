/**
 * Nanyuki Now icon system — IconScout Unicons (fill currentColor).
 * Stable Mark* export names for site chrome; LucideCompat covers admin/forms.
 */
import { UNICONS } from './uniconsPaths';

export function Mark({ className = 'h-4 w-4', children, ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="currentColor"
            {...props}
        >
            {children}
        </svg>
    );
}

function Unicon({ name, className = 'h-4 w-4', ...props }) {
    const html = UNICONS[name];
    if (!html) {
        return null;
    }

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="currentColor"
            {...props}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}

function mark(name) {
    return function IconMark({ className = 'h-4 w-4', ...props }) {
        return <Unicon name={name} className={className} {...props} />;
    };
}
export const UpgradePlansMark = mark('calendar-alt');
export const ForwardMark = mark('arrow-right');
export const LeaveMark = mark('external-link-alt');
export const BackMark = mark('arrow-left');
export const SendMark = mark('telegram-alt');
/** Horizontal paper plane (points right). Prefer over telegram-alt for CTAs. */
export const SendArrowMark = mark('message');
export const AttachMark = mark('paperclip');
export const CloseMark = mark('multiply');
export const TicketMark = mark('ticket');
export const DisclosureMark = mark('angle-down');
export const UploadMark = mark('upload');
export const CropMark = mark('crop-alt');
export const TrashMark = mark('trash-alt');
export const EyeMark = mark('eye');
export const PasskeyMark = mark('key-skeleton');
export const EyeOffMark = mark('eye-slash');
export const SignOutMark = mark('sign-out-alt');
export const BellMark = mark('notification-bell');
export const SearchMark = mark('search');
export const PinMark = mark('map-marker');
export const CalendarMark = mark('calendar-alt');
export const MenuMark = mark('bars');
export const PlusMark = mark('plus');
export const MoreMark = mark('ellipsis-h');
export const UserMark = mark('user');
export const CompassMark = mark('compass');
export const FiltersMark = mark('filter');
export const ListMark = mark('list-ul');
export const MapMark = mark('map');
export const MailMark = mark('envelope');
export const PhoneMark = mark('phone');
export const EmptyListingsMark = mark('smile');
export const EatMark = mark('utensils');
export const StayMark = mark('bed');
export const ExploreMark = mark('camera');
export const ShopMark = mark('bag');
/** Merch cart — IconScout Unicons shopping-bag. */
export const BagMark = mark('shopping-bag');
export const ServicesMark = mark('wrench');
export const PropertyMark = mark('estate');
export const EventMark = mark('calendar-alt');
export const DashboardMark = mark('apps');
export const MessageMark = mark('comment');
export const CardMark = mark('credit-card');
export const GearMark = mark('setting');
export const SunMark = mark('sun');
export const MoonMark = mark('moon');
export const StandardTierMark = mark('star');
export const PremiumTierMark = mark('bolt');

export function HeartMark({ className = 'h-4 w-4', filled = false, ...props }) {
    return <Unicon name="heart" className={className} {...props} />;
}

export function BookmarkMark({ className = 'h-4 w-4', filled = false, ...props }) {
    return <Unicon name={filled ? 'bookmark-full' : 'bookmark'} className={className} {...props} />;
}

export function StarMark({ className = 'h-4 w-4', filled = false, ...props }) {
    return <Unicon name="star" className={className} {...props} />;
}

/** Instagram-style verified badge — scalloped seal with white check. */
export function VerifiedMark({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
                fill="currentColor"
                d="M12 1.15 13.95 3.4l2.95-.55.95 2.85 2.85.95-.55 2.95L22.85 12l-2.25 1.95.55 2.95-2.85.95-.95 2.85-2.95-.55L12 22.85l-1.95-2.25-2.95.55-.95-2.85-2.85-.95.55-2.95L1.15 12l2.25-1.95-.55-2.95 2.85-.95.95-2.85 2.95.55L12 1.15Z"
            />
            <path
                fill="#fff"
                d="M10.35 15.55a.95.95 0 0 1-1.34 0l-2.2-2.2a.95.95 0 1 1 1.34-1.34l1.53 1.53 4.7-4.7a.95.95 0 1 1 1.34 1.34l-5.37 5.37Z"
            />
        </svg>
    );
}

/**
 * Check / tick — IconScout free Phosphor line check.
 * @see https://iconscout.com/icon/check-3601575
 */
export function CheckMark({ className = 'h-4 w-4', ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            className={className}
            aria-hidden="true"
            fill="none"
            {...props}
        >
            <polyline
                points="216 72.005 104 184 48 128.005"
                stroke="currentColor"
                strokeWidth="24"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * Check in circle — IconScout free Phosphor line check-circle (amenities).
 * @see https://iconscout.com/icon/check-circle-3601576
 */
export function CheckCircleMark({ className = 'h-4 w-4', ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            className={className}
            aria-hidden="true"
            fill="none"
            {...props}
        >
            <circle
                cx="128"
                cy="128"
                r="96"
                stroke="currentColor"
                strokeWidth="24"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <polyline
                points="172 104 113.333 160 84 132"
                stroke="currentColor"
                strokeWidth="24"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * GPS / distance — IconScout free line GPS (Widyatmoko P.Y).
 * @see https://iconscout.com/icon/gps-8316870
 */
export function GpsMark({ className = 'h-4 w-4', ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="currentColor"
            {...props}
        >
            <path d="M12.85742 9.19922c-.36133-.60156-1.35352-.60156-1.71484 0l-2.14307 3.57227c-.24072.40137-.17139.91602.16748 1.23828s.85449.36816 1.24463.1084L12 13.05957l1.58838 1.05859c.16895.1123.3623.16797.5542.16797.25049 0 .49902-.09375.69043-.27637.33887-.32227.4082-.83691.16748-1.23828l-2.14307-3.57226z" />
            <path d="M21 11h-1.06946C19.47711 7.38843 16.61157 4.52289 13 4.06946V3c0-.55273-.44775-1-1-1s-1 .44727-1 1v1.06946C7.38843 4.52289 4.52289 7.38843 4.06946 11H3c-.55225 0-1 .44727-1 1s.44775 1 1 1h1.06946C4.52289 16.61157 7.38843 19.47711 11 19.93054V21c0 .55273.44775 1 1 1s1-.44727 1-1v-1.06946c3.61157-.45343 6.47711-3.31897 6.93054-6.93054H21c.55225 0 1-.44727 1-1s-.44775-1-1-1zM12 18c-3.30859 0-6-2.69141-6-6s2.69141-6 6-6 6 2.69141 6 6-2.69141 6-6 6z" />
        </svg>
    );
}

/**
 * Home — Font Awesome glyph by Dave Gandy (via Flaticon).
 * @see https://www.flaticon.com/authors/dave-gandy
 */
export function HomeMark({ className = 'h-4 w-4', ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1792 1792"
            className={className}
            aria-hidden="true"
            fill="currentColor"
            {...props}
        >
            <path d="M1472 992v480q0 26-19 45t-45 19h-384v-384H768v384H384q-26 0-45-19t-19-45V992q0-1 .5-3t.5-3l575-474 575 474q1 2 1 6zm223-69-62 74q-8 9-21 11h-3q-13 0-21-7L896 424l-692 577q-12 8-24 7-13-2-21-11l-62-74q-8-10-7-23.5t11-21.5l719-599q32-26 76-26t76 26l244 204V288q0-14 9-23t23-9h192q14 0 23 9t9 23v408l219 182q10 8 11 21.5t-7 23.5z" />
        </svg>
    );
}

/**
 * Nyuki AI — stylised bee (Kiswahili: nyuki). Brand mark; not a Unicons glyph.
 */
export function NyukiMark({ className = 'h-4 w-4' }) {
    return (
        <Mark className={className}>
            <path
                fillRule="evenodd"
                d="M12 6.2c2.4 0 4.35 2.75 4.35 6.5S14.4 19.2 12 19.2s-4.35-2.75-4.35-6.5S9.6 6.2 12 6.2zM9.15 9.45h5.7v1.35H9.15V9.45zm0 2.6h5.7v1.35H9.15v-1.35zm0 2.6h5.7v1.35H9.15v-1.35z"
            />
            <circle cx="12" cy="4.4" r="2.6" />
            <path d="M10.95 3.5 8.2 1.25l-1 1.2 2.85 2.1z" />
            <path d="M13.05 3.5 15.8 1.25l1 1.2-2.85 2.1z" />
            <circle cx="7.45" cy="1.5" r="1.2" />
            <circle cx="16.55" cy="1.5" r="1.2" />
        </Mark>
    );
}
