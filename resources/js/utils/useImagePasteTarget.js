import { useEffect, useRef, useState } from 'react';
import { imageFilesFromClipboard } from '@/utils/clipboardImages';

/**
 * Paste screenshots into an upload zone by hovering (no click needed).
 * Click handlers stay free to open the file picker.
 *
 * @param {{
 *   disabled?: boolean,
 *   multiple?: boolean,
 *   onFiles?: (files: File[] | File) => void,
 * }} options
 */
export function useImagePasteTarget({
    disabled = false,
    multiple = false,
    onFiles,
} = {}) {
    const hoveredRef = useRef(false);
    const onFilesRef = useRef(onFiles);
    const [hovered, setHovered] = useState(false);
    onFilesRef.current = onFiles;

    useEffect(() => {
        if (disabled) {
            hoveredRef.current = false;
            setHovered(false);
            return undefined;
        }

        const onPaste = (event) => {
            if (!hoveredRef.current) {
                return;
            }

            const tag = event.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') {
                return;
            }

            const files = imageFilesFromClipboard(event.clipboardData);
            if (!files.length) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            const handler = onFilesRef.current;
            if (!handler) {
                return;
            }

            handler(multiple ? files : files[0]);
        };

        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [disabled, multiple]);

    return {
        hovered,
        pasteTargetProps: {
            onPointerEnter: () => {
                if (disabled) {
                    return;
                }
                hoveredRef.current = true;
                setHovered(true);
            },
            onPointerLeave: () => {
                hoveredRef.current = false;
                setHovered(false);
            },
        },
    };
}
