import { motion, useReducedMotion } from 'framer-motion';
import {
    EatMark,
    EventMark,
    ExploreMark,
    ListMark,
    PropertyMark,
    ServicesMark,
    ShopMark,
    StayMark,
} from '@/Components/site/Mark';
import { mainCategories } from '@/data/categories';

const icons = {
    eatDrink: EatMark,
    stay: StayMark,
    thingsToDo: ExploreMark,
    services: ServicesMark,
    shopping: ShopMark,
    properties: PropertyMark,
    events: EventMark,
};

export default function ExploreCategoryTabs({
    categoryKey,
    onCategoryChange,
    pillId = 'explore-category-pill',
}) {
    return (
        <div className="shrink-0 border-b border-olive-200 bg-white">
            <p className="px-3 pb-1.5 pt-2 text-[15px] font-semibold text-olive-700 lg:hidden">
                What are you looking for?
            </p>
            <div className="flex items-stretch">
                <div className="hidden w-[300px] shrink-0 items-center px-4 pb-3 pt-0 lg:flex xl:w-[320px]">
                    <p className="text-[15px] font-semibold text-olive-700">
                        What are you looking for?
                    </p>
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2 py-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-1.5 sm:px-3 sm:py-2.5 [&::-webkit-scrollbar]:hidden">
                    <TabButton
                        active={!categoryKey}
                        label="All"
                        icon={ListMark}
                        pillId={pillId}
                        onClick={() => onCategoryChange(null)}
                    />
                    {mainCategories.map((cat) => {
                        const Icon = icons[cat.key] ?? ListMark;
                        return (
                            <TabButton
                                key={cat.key}
                                active={categoryKey === cat.key}
                                label={cat.label}
                                icon={Icon}
                                pillId={pillId}
                                onClick={() =>
                                    onCategoryChange(
                                        categoryKey === cat.key
                                            ? null
                                            : cat.key,
                                    )
                                }
                            />
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function TabButton({ active, label, icon: Icon, onClick, pillId }) {
    const reduceMotion = useReducedMotion();

    return (
        <button
            type="button"
            onClick={onClick}
            aria-current={active ? 'true' : undefined}
            className={`relative flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition sm:min-h-11 sm:px-4 ${
                active
                    ? 'text-earth-dusk'
                    : 'text-earth-dusk/90 hover:text-earth-dusk'
            }`}
        >
            {active ? (
                <motion.span
                    layoutId={pillId}
                    className="absolute inset-0 rounded-full border border-olive-200 bg-olive-100"
                    transition={
                        reduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    aria-hidden
                />
            ) : null}
            <Icon
                className={`relative z-10 h-5 w-5 shrink-0 ${
                    active ? 'text-mustard-deep' : 'text-earth-dusk'
                }`}
            />
            <span className="relative z-10 whitespace-nowrap font-semibold text-earth-dusk">
                {label}
            </span>
        </button>
    );
}
