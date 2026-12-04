/**
 * Image files from a paste or drop DataTransfer (screenshots, copied images).
 *
 * @param {DataTransfer | null | undefined} data
 * @returns {File[]}
 */
export function imageFilesFromClipboard(data) {
    if (!data) {
        return [];
    }

    const fromItems = [];
    const items = data.items;
    if (items?.length) {
        for (let i = 0; i < items.length; i += 1) {
            const item = items[i];
            if (item.kind === 'file' && item.type?.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) {
                    fromItems.push(file);
                }
            }
        }
    }

    if (fromItems.length) {
        return fromItems;
    }

    return Array.from(data.files || []).filter((file) =>
        file.type?.startsWith('image/'),
    );
}
