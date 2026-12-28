"use client";

import React from 'react';

interface PlaceholderCardProps {
  title: string;
  description: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function PlaceholderCard({ title, description, className, style }: PlaceholderCardProps) {
  return (
    <div
      style={style}
      className={`bg-white rounded-[16px] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.04)] flex flex-col justify-center items-center text-center ${className}`}
    >
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500">{description}</p>
    </div>
  );
}
