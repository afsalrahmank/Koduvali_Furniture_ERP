'use client';

import React, { useRef, useEffect, useState } from 'react';

interface AutoSizeTextProps {
    children: string;
    maxFontSize?: number;
    minFontSize?: number;
    className?: string;
}

export function AutoSizeText({
    children,
    maxFontSize = 23,
    minFontSize = 12, // Reduced min font size for extreme cases
    className = ""
}: AutoSizeTextProps) {
    const textRef = useRef<HTMLSpanElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [fontSize, setFontSize] = useState(maxFontSize);

    useEffect(() => {
        if (!textRef.current || !containerRef.current) return;

        const textElement = textRef.current;
        const container = containerRef.current;

        const checkOverflow = () => {
            // Temporarily set to max size to measure the "natural" width
            textElement.style.fontSize = `${maxFontSize}px`;

            // Use getBoundingClientRect for sub-pixel precision
            const textWidth = textElement.getBoundingClientRect().width;
            const containerWidth = container.getBoundingClientRect().width;

            if (textWidth > containerWidth && containerWidth > 0) {
                const scale = containerWidth / textWidth;
                // Use a more conservative safety factor (0.90) to ensure no clipping occurs
                const newSize = Math.max(minFontSize, Math.floor(maxFontSize * scale * 0.90));
                setFontSize(newSize);
                textElement.style.fontSize = `${newSize}px`;
            } else {
                setFontSize(maxFontSize);
                textElement.style.fontSize = `${maxFontSize}px`;
            }
        };

        // Use ResizeObserver for more reliable measurements
        const resizeObserver = new ResizeObserver(() => checkOverflow());
        resizeObserver.observe(container);

        // Initial check
        checkOverflow();

        return () => resizeObserver.disconnect();
    }, [children, maxFontSize, minFontSize]);

    return (
        <div ref={containerRef} className={`w-full overflow-hidden ${className}`}>
            <span
                ref={textRef}
                className="font-semibold leading-8 tracking-[-0.02em] text-[#1E293B] whitespace-nowrap tabular-nums antialiased"
                style={{ fontSize: `${fontSize}px` }}
            >
                {children}
            </span>
        </div>
    );
}
