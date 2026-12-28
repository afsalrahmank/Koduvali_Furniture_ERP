"use client";

import React from "react";

type Switcher1Props = {
  checked: boolean;
  onChange: () => void;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeStyles = {
  md: {
    track: "h-7 w-12",
    dot: "h-5 w-5",
    dotPos: "left-1 top-1",
    translate: "translate-x-5",
  },
  sm: {
    track: "h-6 w-11",
    dot: "h-4 w-4",
    dotPos: "left-1 top-1",
    translate: "translate-x-5",
  },
  lg: {
    track: "h-5 w-9",
    dot: "h-4 w-4",
    dotPos: "left-[2px] top-[2px]",
    translate: "translate-x-5",
  },
};

/**
 * Toggle switch styled per provided design.
 */
const Switcher1: React.FC<Switcher1Props> = ({
  checked,
  onChange,
  size = "md",
  className = "",
}) => {
  const styles = sizeStyles[size];

  return (
    <label className={`flex cursor-pointer select-none items-center ${className}`}>
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="sr-only"
        />
        <div
          className={`block rounded-full transition-colors ${styles.track} ${
            checked ? "bg-[#4F46E5]" : "bg-[#E5E7EB]"
          }`}
        ></div>
        <div
          className={`dot absolute rounded-full bg-white shadow transition-transform ${styles.dot} ${styles.dotPos} ${
            checked ? styles.translate : ""
          }`}
        ></div>
      </div>
    </label>
  );
};

export default Switcher1;