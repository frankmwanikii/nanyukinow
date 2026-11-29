import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

const STORAGE_KEY = 'nanyuki_merch_cart_v1';
const MerchCartContext = createContext(null);

function lineKey(item) {
    return [
        item.productId,
        item.color || '',
        item.size || '',
    ].join('::');
}

function loadCart() {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function MerchCartProvider({ children }) {
    const [items, setItems] = useState(() => loadCart());
    const [open, setOpen] = useState(false);

    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch {
            // ignore quota / private mode
        }
    }, [items]);

    const addItem = useCallback((product, extras = {}) => {
        const qty = Math.max(1, Number(extras.qty) || 1);
        const nextItem = {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: Number(product.price) || 0,
            image: product.image || null,
            color: extras.color || null,
            size: extras.size || null,
            qty,
        };
        const key = lineKey(nextItem);

        setItems((prev) => {
            const existing = prev.find((row) => lineKey(row) === key);
            if (existing) {
                return prev.map((row) =>
                    lineKey(row) === key
                        ? { ...row, qty: Math.min(20, row.qty + qty) }
                        : row,
                );
            }
            return [...prev, nextItem];
        });
        setOpen(true);
    }, []);

    const updateQty = useCallback((key, qty) => {
        const nextQty = Math.max(0, Math.min(20, Number(qty) || 0));
        setItems((prev) =>
            prev
                .map((row) =>
                    lineKey(row) === key ? { ...row, qty: nextQty } : row,
                )
                .filter((row) => row.qty > 0),
        );
    }, []);

    const removeItem = useCallback((key) => {
        setItems((prev) => prev.filter((row) => lineKey(row) !== key));
    }, []);

    const clear = useCallback(() => setItems([]), []);

    const count = useMemo(
        () => items.reduce((sum, row) => sum + (Number(row.qty) || 0), 0),
        [items],
    );

    const subtotal = useMemo(
        () =>
            items.reduce(
                (sum, row) =>
                    sum + (Number(row.price) || 0) * (Number(row.qty) || 0),
                0,
            ),
        [items],
    );

    const value = useMemo(
        () => ({
            items,
            open,
            setOpen,
            addItem,
            updateQty,
            removeItem,
            clear,
            count,
            subtotal,
            lineKey,
        }),
        [
            items,
            open,
            addItem,
            updateQty,
            removeItem,
            clear,
            count,
            subtotal,
        ],
    );

    return (
        <MerchCartContext.Provider value={value}>
            {children}
        </MerchCartContext.Provider>
    );
}

export function useMerchCart() {
    const ctx = useContext(MerchCartContext);
    if (!ctx) {
        throw new Error('useMerchCart must be used within MerchCartProvider');
    }
    return ctx;
}

export function useMerchCartOptional() {
    return useContext(MerchCartContext);
}
