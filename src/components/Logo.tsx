/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  variant?: 'light' | 'dark' | 'color';
}

export default function Logo({ className = '', iconOnly = false, variant = 'color' }: LogoProps) {
  // SVG colors based on Variant
  const tagColor = variant === 'dark' ? '#FFFFFF' : '#0A84FF';
  const sparklesColor = variant === 'light' ? '#111827' : '#0A84FF';
  const textColor = variant === 'light' ? 'text-gray-900' : variant === 'dark' ? 'text-white' : 'text-gray-900';

  return (
    <div id="pricecheck-logo-container" className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Smart Price Tag + AI Lens Emblem */}
      <svg
        id="pricecheck-svg-emblem"
        className="w-8 h-8 md:w-9 md:h-9"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Animated outer ring */}
        <circle cx="18" cy="18" r="16" stroke={tagColor} strokeOpacity="0.2" strokeWidth="1.5" />
        
        {/* Dynamic Price Tag */}
        <path
          d="M11 21.5L20 12.5C20.6 11.9 21.4 11.5 22.3 11.5H24.5C25.3 11.5 26 12.2 26 13V15.2C26 16.1 25.6 16.9 25 17.5L16 26.5C14.7 27.8 12.3 27.8 11 26.5L11 26.5C9.7 25.2 9.7 22.8 11 21.5Z"
          fill={variant === 'dark' ? '#1F2937' : '#E0F0FF'}
          stroke={tagColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Tag String-hole */}
        <circle cx="22.5" cy="15" r="1.5" fill={tagColor} />

        {/* AI Sparkle Node */}
        <path
          d="M17 17C17 18.5 18 19 19.5 19C18 19 17 19.5 17 21C17 19.5 16 19 14.5 19C16 19 17 18.5 17 17Z"
          fill={sparklesColor}
        />
        
        {/* Crosshair pulse representing camera scanner */}
        <path
          d="M18 5V7M18 29V31M5 18H7M29 18H31"
          stroke={tagColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      </svg>

      {/* Brand Text */}
      {!iconOnly && (
        <span id="pricecheck-logo-text" className={`font-sans text-xl md:text-2xl font-black tracking-tight flex items-center ${textColor}`}>
          <span className="text-emerald-500">Price</span><span className="text-[#0A84FF]">Check</span>
          <span className="ml-1 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-[#E0F0FF] text-[#0A84FF] dark:bg-[#112F4D] dark:text-[#38BDF8] tracking-widest leading-none">
            AI
          </span>
        </span>
      )}
    </div>
  );
}
