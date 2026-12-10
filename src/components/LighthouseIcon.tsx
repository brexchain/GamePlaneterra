import React from 'react';

interface LighthouseIconProps {
  className?: string;
}

export const LighthouseIcon: React.FC<LighthouseIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {/* Twin beacon light beams */}
    <path d="M9 5.5 3.5 3.5" className="opacity-85" />
    <path d="M9 7.5 3.5 9.5" className="opacity-70" />
    <path d="M15 5.5 20.5 3.5" className="opacity-85" />
    <path d="M15 7.5 20.5 9.5" className="opacity-70" />
    {/* Lantern roof + beacon chamber */}
    <path d="M9.5 4.5 12 2.2l2.5 2.3" />
    <rect x="9.5" y="4.5" width="5" height="3.2" rx="0.6" />
    <path d="M8.5 7.7h7" />
    {/* Tapered lighthouse tower */}
    <path d="M9.6 7.7 8.4 20.5h7.2L14.4 7.7" />
    <path d="M9.2 12.2h5.6" />
    <path d="M8.8 16.4h6.4" />
    {/* Solid cliff / foundation line */}
    <path d="M5.5 20.5h13" />
  </svg>
);
