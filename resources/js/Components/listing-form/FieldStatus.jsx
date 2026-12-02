import FieldError from './FieldError';

function StatusTick({ className = 'h-4 w-4' }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            aria-hidden="true"
            fill="none"
        >
            <path
                d="M5 12.5 10 17.5 19 7"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/**
 * Live field feedback: error message, or a quiet success tick.
 */
export default function FieldStatus({
    id,
    error = null,
    success = false,
    successMessage = 'Looks good',
}) {
    if (error) {
        return <FieldError id={id} message={error} />;
    }

    if (!success) {
        return null;
    }

    return (
        <p
            id={id}
            className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-olive-700 dark:text-olive-300"
            aria-live="polite"
        >
            <StatusTick className="h-4 w-4 shrink-0 text-olive-700 dark:text-olive-300" />
            <span>{successMessage}</span>
        </p>
    );
}
