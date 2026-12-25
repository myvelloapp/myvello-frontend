import React, { useId } from "react";

interface GarageShieldIconProps {
  className?: string;
  /** When true, renders solid filled silhouette with transparent cutouts (active state). */
  filled?: boolean;
}

/**
 * Minimal 24x24 front-facing car + protection shield checkmark icon inspired by MyVello's
 * Garage brand emblem, styled to match Lucide sidebar icons at 16px–22px.
 */
export function GarageShieldIcon({ className, filled = false }: GarageShieldIconProps) {
  const maskId = useId();

  if (filled) {
    return (
      <svg
        viewBox="1.4 1.3 21.2 21.2"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <mask id={`${maskId}-car`}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            {/* Windshield cutout */}
            <path d="M5.75 13.7L6.7 11.2C6.95 10.55 7.5 10.2 8.2 10.2H11.55C11.95 11.4 12.65 12.45 13.65 13.3L13.5 13.7H5.75Z" fill="black" />
            {/* Left & Right headlight cutouts */}
            <rect x="5" y="15.9" width="2.6" height="1.55" rx="0.65" fill="black" />
            <rect x="11.2" y="15.9" width="2.6" height="1.55" rx="0.65" fill="black" />
            {/* Separation gap around shield */}
            <path
              d="M17.2 1.6L22.2 3.55V7.7C22.2 10.95 20.1 13.15 17.2 14.15C14.3 13.15 12.2 10.95 12.2 7.7V3.55L17.2 1.6Z"
              fill="black"
            />
          </mask>
          <mask id={`${maskId}-shield`}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            {/* Crisp checkmark cutout inside filled shield */}
            <path
              d="M15.15 7.8L16.6 9.25L19.45 6.3"
              stroke="black"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
        </defs>

        {/* Filled Front-Facing Car */}
        <g mask={`url(#${maskId}-car)`}>
          {/* Wheels */}
          <rect x="3.4" y="18.7" width="3.1" height="2.7" rx="1.1" fill="currentColor" />
          <rect x="12.3" y="18.7" width="3.1" height="2.7" rx="1.1" fill="currentColor" />
          {/* Side Mirrors */}
          <rect x="1.85" y="12.3" width="2.3" height="1.75" rx="0.8" fill="currentColor" />
          <rect x="14.65" y="12.3" width="2.3" height="1.75" rx="0.8" fill="currentColor" />
          {/* Car Body & Cabin */}
          <path
            d="M4.2 13.5L5.45 10.35C5.9 9.25 6.9 8.6 8.1 8.6H10.7C11.9 8.6 12.9 9.25 13.35 10.35L14.6 13.5C15.55 13.9 16.15 14.8 16.15 15.85V18.2C16.15 19.05 15.45 19.75 14.6 19.75H4.2C3.35 19.75 2.65 19.05 2.65 18.2V15.85C2.65 14.8 3.25 13.9 4.2 13.5Z"
            fill="currentColor"
          />
        </g>

        {/* Filled Top-Right Protection Shield with Checkmark */}
        <path
          d="M17.2 2.75L21.1 4.25V7.65C21.1 10.25 19.4 12.1 17.2 12.95C15 12.1 13.3 10.25 13.3 7.65V4.25L17.2 2.75Z"
          fill="currentColor"
          mask={`url(#${maskId}-shield)`}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="1.4 1.3 21.2 21.2"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outline Front-Facing Car */}
      <path
        d="M12.3 9.2H8.05C7.05 9.2 6.2 9.8 5.85 10.75L4.7 13.85C3.85 14.2 3.3 15 3.3 15.95V18.1C3.3 18.85 3.9 19.45 4.65 19.45H14.15C14.9 19.45 15.5 18.85 15.5 18.1V15.95C15.5 15.05 15 14.25 14.2 13.9L14.05 13.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Windshield line */}
      <path
        d="M4.8 13.9H12.9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Side mirror (left) */}
      <path
        d="M2.25 13.2H3.65"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Wheels */}
      <path
        d="M5.25 19.6V20.85M13.55 19.6V20.85"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Headlights */}
      <circle cx="6.25" cy="16.65" r="0.85" fill="currentColor" />
      <circle cx="12.55" cy="16.65" r="0.85" fill="currentColor" />

      {/* Top-Right Protection Shield with Checkmark */}
      <path
        d="M17.2 2.85L21 4.3V7.65C21 10.15 19.35 11.95 17.2 12.75C15.05 11.95 13.4 10.15 13.4 7.65V4.3L17.2 2.85Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.65 7.75L16.75 8.85L18.9 6.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Convenience outline wrapper for component-typed nav arrays. */
export function GarageShieldOutlineIcon({ className }: { className?: string }) {
  return <GarageShieldIcon className={className} filled={false} />;
}

/** Convenience filled wrapper for component-typed nav arrays. */
export function GarageShieldFilledIcon({ className }: { className?: string }) {
  return <GarageShieldIcon className={className} filled={true} />;
}
