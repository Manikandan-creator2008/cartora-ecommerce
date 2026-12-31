import React from 'react';

// Original reusable Cartora brand logo: tilted purple-to-orchid shopping bag,
// minimalist shopping cart mark, orbital swoosh ribbon, and twin sparkles.
export function CartoraLogoMark({ size = 32, className = '', decorative = true, variant = 'hero' }) {
  const uid = variant === 'hero' ? 'cartora-hero' : 'cartora-nav';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Cartora logo'}
    >
      <defs>
        <linearGradient id={`${uid}-bag`} x1="34" y1="24" x2="104" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="52%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#C026D3" />
        </linearGradient>
        <linearGradient id={`${uid}-handle`} x1="56" y1="8" x2="86" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#D946EF" />
        </linearGradient>
        <linearGradient id={`${uid}-swoosh`} x1="16" y1="84" x2="122" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="58%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#E879F9" />
        </linearGradient>
        <linearGradient id={`${uid}-spark`} x1="98" y1="10" x2="124" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#C026D3" />
        </linearGradient>
      </defs>

      {/* Back handle arc */}
      <path
        d="M57 35C57 18.5 64 11 72 11C80 11 87 18.5 87 35"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="5.2"
        strokeLinecap="round"
        transform="rotate(-8 72 35)"
      />

      {/* Tilted shopping bag body */}
      <g transform="rotate(-7 70 64)">
        <path
          d="M42 36C42.6 31.8 46.2 28.8 50.4 28.8H90.8C95 28.8 98.6 31.8 99.2 36L106.5 88.2C107.2 93.4 103.2 98 98 98H43.2C38 98 34 93.4 34.7 88.2L42 36Z"
          fill={`url(#${uid}-bag)`}
        />
        {/* Handle eyelets */}
        <circle cx="57" cy="40" r="3.4" fill="#3B0764" fillOpacity="0.45" />
        <circle cx="84" cy="40" r="3.4" fill="#3B0764" fillOpacity="0.45" />

        {/* Clean white shopping cart mark */}
        <path
          d="M51 54H57.5L62.2 75.5C62.6 77.5 64.4 79 66.5 79H84.8C86.9 79 88.7 77.6 89.2 75.5L92.5 61H60.2"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="68" y1="67" x2="84.5" y2="67" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
        <line x1="70" y1="73" x2="82.5" y2="73" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
        <circle cx="67" cy="86" r="3.2" fill="#FFFFFF" />
        <circle cx="84" cy="86" r="3.2" fill="#FFFFFF" />
      </g>

      {/* Orbital swoosh ribbon */}
      <path
        d="M32 62C14 75 18 96 54 96C88 96 118 81 120 65C121 57 113 51 103 49"
        stroke={`url(#${uid}-swoosh)`}
        strokeWidth="6.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Lower accent wave */}
      <path
        d="M31 99C54 108 92 103 112 110"
        stroke={`url(#${uid}-swoosh)`}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Twin four-point sparkles */}
      <path
        d="M112 12L114.6 20.4L123 23L114.6 25.6L112 34L109.4 25.6L101 23L109.4 20.4L112 12Z"
        fill={`url(#${uid}-spark)`}
      />
      <path
        d="M126 27L127.6 31.4L132 33L127.6 34.6L126 39L124.4 34.6L120 33L124.4 31.4L126 27Z"
        fill={`url(#${uid}-spark)`}
        opacity="0.85"
      />
    </svg>
  );
}

// Matching minimalist Customer role emblem (head + shoulders + curved swoosh)
export function CustomerRoleIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="cust-icon-grad" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="21" r="9.5" fill="url(#cust-icon-grad)" />
      <path
        d="M17 44C17 36.8 23.7 32.5 32 32.5C40.3 32.5 47 36.8 47 44"
        fill="url(#cust-icon-grad)"
      />
      <path
        d="M14 48C21 43.5 31 44.5 37 46.5C42 48.2 47.5 47.4 52 43.5C48.5 50.8 41 53 33.5 51.5C27 50.2 21 51.5 14 48Z"
        fill="#7C3AED"
        opacity="0.92"
      />
    </svg>
  );
}

// Matching minimalist Admin role emblem (shield + crown)
export function AdminRoleIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="adm-icon-grad" x1="14" y1="8" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#C026D3" />
        </linearGradient>
      </defs>
      <path
        d="M32 9L50 15.5V30.5C50 42.2 42.2 50.8 32 55C21.8 50.8 14 42.2 14 30.5V15.5L32 9Z"
        fill="#F5F0FF"
        stroke="url(#adm-icon-grad)"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 37L21 25.5L27.5 30L32 23L36.5 30L43 25.5L41.5 37H22.5Z"
        fill="url(#adm-icon-grad)"
      />
      <rect x="23" y="39.2" width="18" height="2.6" rx="1.3" fill="url(#adm-icon-grad)" />
    </svg>
  );
}
