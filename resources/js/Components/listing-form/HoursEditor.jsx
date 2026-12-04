import { DAYS, defaultHours, label } from './fieldStyles';
import { Copy } from '@/Components/site/LucideCompat';
import { dayHoursStatus } from '@/utils/dayHoursStatus';
import { joinTime12, splitTime12 } from '@/utils/time12';

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) =>
    String(i).padStart(2, '0'),
);

function formatDay(day) {
    return {
        full: day,
        short: day.slice(0, 3),
    };
}

function StatusChoice({ status, onChange }) {
    return (
        <div
            role="group"
            aria-label="Day status"
            className="inline-flex h-9 shrink-0 overflow-hidden rounded-full border border-olive-200 dark:border-olive-700"
        >
            {[
                { value: 'open', label: 'Open' },
                { value: 'closed', label: 'Closed' },
            ].map((option) => {
                const active = status === option.value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                            onChange(active ? 'unset' : option.value)
                        }
                        className={`min-w-[4.25rem] px-3 text-xs font-semibold transition ${
                            active
                                ? option.value === 'open'
                                    ? 'bg-olive-900 text-white dark:bg-mustard dark:text-earth-dusk'
                                    : 'bg-olive-200 text-olive-800 dark:bg-olive-700 dark:text-olive-100'
                                : 'bg-white text-olive-500 hover:bg-olive-50 dark:bg-olive-950 dark:text-olive-400 dark:hover:bg-olive-900'
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

function PeriodToggle({ period, disabled, onChange, ariaLabel }) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={`inline-flex h-10 shrink-0 overflow-hidden rounded-xl border ${
                disabled
                    ? 'border-olive-100 dark:border-olive-800'
                    : 'border-olive-200 dark:border-olive-700'
            }`}
        >
            {['am', 'pm'].map((option) => {
                const active = period === option;
                return (
                    <button
                        key={option}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => onChange(option)}
                        className={`min-w-[2.75rem] px-2 text-xs font-bold uppercase tracking-wide transition disabled:cursor-not-allowed ${
                            active
                                ? 'bg-olive-900 text-white dark:bg-mustard dark:text-earth-dusk'
                                : 'bg-white text-olive-600 hover:bg-olive-50 dark:bg-olive-950 dark:text-olive-300 dark:hover:bg-olive-900'
                        }`}
                    >
                        {option}
                    </button>
                );
            })}
        </div>
    );
}

function TimeField({ value, disabled, onChange, ariaLabel }) {
    const { hour12, minute, period } = splitTime12(value || '08:00');
    const minuteValue = String(minute).padStart(2, '0');

    const commit = (next) => {
        onChange(
            joinTime12(
                next.hour12 ?? hour12,
                next.minute ?? minute,
                next.period ?? period,
            ),
        );
    };

    const selectClass = `h-10 min-w-0 appearance-none rounded-xl border bg-white px-2 text-sm font-semibold tabular-nums text-olive-900 outline-none transition focus:border-mustard focus:ring-2 focus:ring-mustard/30 disabled:cursor-not-allowed disabled:bg-olive-50/80 disabled:text-olive-400 dark:bg-olive-950 dark:text-olive-50 dark:disabled:bg-olive-900 dark:disabled:text-olive-600 ${
        disabled
            ? 'border-olive-100 dark:border-olive-800'
            : 'border-olive-200 dark:border-olive-700'
    }`;

    return (
        <div
            className="inline-flex min-w-0 flex-wrap items-center gap-1.5"
            aria-label={ariaLabel}
        >
            <select
                aria-label={`${ariaLabel} hour`}
                value={hour12}
                disabled={disabled}
                onChange={(e) =>
                    commit({ hour12: Number(e.target.value) })
                }
                className={`${selectClass} w-[3.5rem]`}
            >
                {HOUR_OPTIONS.map((hour) => (
                    <option key={hour} value={hour}>
                        {hour}
                    </option>
                ))}
            </select>
            <span
                className="text-sm font-semibold text-olive-400"
                aria-hidden
            >
                :
            </span>
            <select
                aria-label={`${ariaLabel} minutes`}
                value={minuteValue}
                disabled={disabled}
                onChange={(e) =>
                    commit({ minute: Number(e.target.value) })
                }
                className={`${selectClass} w-[3.75rem]`}
            >
                {MINUTE_OPTIONS.map((mins) => (
                    <option key={mins} value={mins}>
                        {mins}
                    </option>
                ))}
            </select>
            <PeriodToggle
                period={period}
                disabled={disabled}
                ariaLabel={`${ariaLabel} am or pm`}
                onChange={(nextPeriod) => commit({ period: nextPeriod })}
            />
        </div>
    );
}

function applyStatus(row, status) {
    if (status === 'unset') {
        return {
            ...row,
            closed: null,
            open: '',
            close: '',
        };
    }
    if (status === 'closed') {
        return {
            ...row,
            closed: true,
        };
    }
    return {
        ...row,
        closed: false,
        open: row.open || '08:00',
        close: row.close || '18:00',
    };
}

function copyHoursFrom(source) {
    return {
        open: source.open || '',
        close: source.close || '',
        closed:
            source.closed === true
                ? true
                : source.closed === false
                  ? false
                  : null,
    };
}

export default function HoursEditor({
    hours,
    onChange,
    title = 'Opening hours',
    helpText = 'Choose Open or Closed for each day. Times use am and pm.',
}) {
    const rows = hours?.length ? hours : defaultHours();

    const update = (index, patch) => {
        const next = rows.map((row, i) =>
            i === index ? { ...row, ...patch } : row,
        );
        onChange(next);
    };

    const copyToAll = (sourceIndex) => {
        const source = rows[sourceIndex];
        if (!source) return;
        const copied = copyHoursFrom(source);
        onChange(rows.map((row) => ({ ...row, ...copied })));
    };

    const copyWeekdays = (sourceIndex) => {
        const source = rows[sourceIndex];
        if (!source) return;
        const copied = copyHoursFrom(source);
        onChange(
            rows.map((row, i) => {
                const day = row.day || DAYS[i];
                if (day === 'Sunday') {
                    return { ...row, closed: true };
                }
                return { ...row, ...copied };
            }),
        );
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className={label}>{title}</p>
                    <p className="text-xs text-olive-500 dark:text-olive-400">
                        {helpText}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => copyToAll(0)}
                        className="inline-flex items-center gap-1.5 rounded-sm bg-olive-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-olive-800 dark:bg-mustard dark:text-earth-dusk dark:hover:bg-mustard/90"
                    >
                        <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                        Copy schedule to all
                    </button>
                    <button
                        type="button"
                        onClick={() => copyWeekdays(0)}
                        className="inline-flex items-center gap-1.5 rounded-sm border border-olive-200 bg-white px-3 py-2 text-xs font-semibold text-olive-800 transition hover:border-olive-300 hover:bg-olive-50 dark:border-olive-700 dark:bg-olive-950 dark:text-olive-100 dark:hover:border-olive-600 dark:hover:bg-olive-900"
                    >
                        Mon to Sat, Sun closed
                    </button>
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-olive-200/80 dark:bg-olive-950 dark:shadow-none dark:ring-olive-800">
                <div className="hidden items-center gap-3 border-b border-olive-100 bg-olive-50/70 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-olive-500 dark:border-olive-800 dark:bg-olive-900/70 dark:text-olive-400 lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)_8.75rem_2.25rem]">
                    <span>Day</span>
                    <span>Hours</span>
                    <span className="text-center">Status</span>
                    <span className="sr-only">Copy</span>
                </div>

                <ul className="divide-y divide-olive-100 dark:divide-olive-800">
                    {rows.map((row, index) => {
                        const day = formatDay(row.day || DAYS[index]);
                        const status = dayHoursStatus(row);
                        const timesDisabled = status !== 'open';

                        return (
                            <li
                                key={day.full}
                                className={`px-3 py-3.5 transition md:px-4 ${
                                    status === 'open'
                                        ? 'bg-white dark:bg-olive-950'
                                        : 'bg-olive-50/50 dark:bg-olive-900/40'
                                }`}
                            >
                                <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)_8.75rem_2.25rem] lg:items-center lg:gap-3">
                                    <div className="flex items-center justify-between gap-3 lg:block">
                                        <p className="text-sm font-semibold text-olive-950 dark:text-olive-50">
                                            <span className="lg:hidden">
                                                {day.short}
                                            </span>
                                            <span className="hidden lg:inline">
                                                {day.full}
                                            </span>
                                        </p>
                                        <div className="lg:hidden">
                                            <StatusChoice
                                                status={status}
                                                onChange={(nextStatus) =>
                                                    onChange(
                                                        rows.map((item, i) =>
                                                            i === index
                                                                ? applyStatus(
                                                                      item,
                                                                      nextStatus,
                                                                  )
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div
                                        className={`flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${
                                            timesDisabled
                                                ? 'pointer-events-none opacity-40'
                                                : ''
                                        }`}
                                    >
                                        <TimeField
                                            value={row.open}
                                            disabled={timesDisabled}
                                            ariaLabel={`${day.full} opens`}
                                            onChange={(open) =>
                                                update(index, { open })
                                            }
                                        />
                                        <span
                                            className="hidden shrink-0 text-xs font-semibold text-olive-400 sm:inline"
                                            aria-hidden
                                        >
                                            to
                                        </span>
                                        <TimeField
                                            value={row.close}
                                            disabled={timesDisabled}
                                            ariaLabel={`${day.full} closes`}
                                            onChange={(close) =>
                                                update(index, { close })
                                            }
                                        />
                                    </div>

                                    <div className="hidden justify-center lg:flex">
                                        <StatusChoice
                                            status={status}
                                            onChange={(nextStatus) =>
                                                onChange(
                                                    rows.map((item, i) =>
                                                        i === index
                                                            ? applyStatus(
                                                                  item,
                                                                  nextStatus,
                                                              )
                                                            : item,
                                                    ),
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="flex justify-end lg:justify-center">
                                        <button
                                            type="button"
                                            title={`Copy ${day.full} hours to every day`}
                                            disabled={status !== 'open'}
                                            onClick={() => copyToAll(index)}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-olive-500 transition hover:bg-olive-100 hover:text-olive-900 disabled:pointer-events-none disabled:opacity-30 dark:text-olive-400 dark:hover:bg-olive-800 dark:hover:text-olive-100"
                                        >
                                            <Copy
                                                className="h-3.5 w-3.5"
                                                strokeWidth={2}
                                            />
                                            <span className="sr-only">
                                                Copy {day.full} to all days
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}
