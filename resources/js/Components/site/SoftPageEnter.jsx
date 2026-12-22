import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Soft fade/rise when Inertia navigates to a new public page.
 * Remounts on URL change so the CSS enter animation can replay.
 * The enter class is removed after the animation so leftover transforms
 * cannot trap position:fixed descendants (listing Call / Message bar).
 */
export default function SoftPageEnter({ children, className = '' }) {
    const { url } = usePage();
    const reduce = useReducedMotion();
    const path = typeof url === 'string' ? url.split('?')[0] : url;
    const [entered, setEntered] = useState(Boolean(reduce));
    const [seenPath, setSeenPath] = useState(path);

    if (path !== seenPath) {
        setSeenPath(path);
        setEntered(Boolean(reduce));
    }

    useEffect(() => {
        if (reduce) {
            setEntered(true);
        }
    }, [reduce]);

    const animate = !reduce && !entered;

    return (
        <div
            key={path}
            className={`${animate ? 'nn-page-enter' : ''} ${className}`.trim()}
            onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) {
                    setEntered(true);
                }
            }}
        >
            {children}
        </div>
    );
}
