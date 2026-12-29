import React from 'react';

export function ArrowRight({ className = '' }) {
  return (
    <svg
      className={`inline-block w-[1.05em] h-[1.05em] align-[-0.17em] ${className}`}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path
        d="M2 8h11M9 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function ArrowDown({ className = '' }) {
  return (
    <svg
      className={`inline-block w-[1.05em] h-[1.05em] align-[-0.17em] ${className}`}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path
        d="M8 2v11M4 9l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function PixelScreenIcon({ className = '' }) {
  return (
    <svg
      className={`ico ${className}`}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 0h6v1H1zM0 1h1v6H0zM7 1h1v6H7zM1 7h6v1H1zM2 2h1v1H2zM5 2h1v1H5zM2 5h4v1H2z"
      />
    </svg>
  );
}
