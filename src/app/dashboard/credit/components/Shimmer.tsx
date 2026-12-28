"use client";

import React from 'react';

interface ShimmerProps {
    width?: string | number;
    height?: string | number;
    className?: string;
    borderRadius?: string | number;
}

export const Shimmer: React.FC<ShimmerProps> = ({
    width = '100%',
    height = '1em',
    className = '',
    borderRadius = '4px'
}) => {
    return (
        <div
            className={`animate-pulse bg-gray-200 ${className}`}
            style={{
                width: typeof width === 'number' ? `${width}px` : width,
                height: typeof height === 'number' ? `${height}px` : height,
                borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius
            }}
        />
    );
};

export default Shimmer;
