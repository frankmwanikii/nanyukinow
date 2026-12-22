import { usePage } from '@inertiajs/react';
import { useReducedMotion } from 'framer-motion';

/**
 * Soft fade/rise when Inertia navigates to a new public page.
 * Remounts on URL change so the CSS enter animation can replay.
 */
export default function SoftPageEnter({ children, className = '' }) {
    const { url } = usePage();
    const reduce = useReducedMotion();
    const path = typeof url === 'string' ? url.split('?')[0] : url;

    return (
        <div
            key={path}
            className={`${reduce ? '' : 'nn-page-enter'} ${className}`.trim()}
        >
            {children}
        </div>
    );
}
