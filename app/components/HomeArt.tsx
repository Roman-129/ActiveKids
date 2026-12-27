import type { ReactNode } from 'react';

export const categoryIcons: Record<string, ReactNode> = {
  futbol: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="m12 8 4 3-1.5 4.6h-5L8 11zM12 8V5l3.5-2.3M12 5 8.5 2.7M8 11 5 10 2.2 14M5 10 4.3 5.6M16 11l3-1 2.8 4M19 10l.7-4.4M9.5 15.6 7.7 18l1.2 3.5M7.7 18H4M14.5 15.6l1.8 2.4-1.2 3.5M16.3 18H20" />
  </svg>,
  tantsy: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="5.5" cy="17.5" r="3.2" />
    <circle cx="17.5" cy="17.5" r="3.2" />
    <path d="M8.7 17.5V3.4h12v14.1" />
  </svg>,
  shakhmaty: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 21h15l-1-3H6l-1 3Zm2-3c.5-3.1 2.6-4.5 5.1-6.6l.8-2.2-3.8 2.1-2.4 2L3.5 11 9 4.9 8.5 2l4.1 1.5c5.5.9 7.5 7 5.3 14.5Z" />
    <circle cx="9.4" cy="7.6" r=".9" fill="currentColor" stroke="none" />
  </svg>,
  penie: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="7.8" y="1.5" width="8.4" height="13" rx="4.2" />
    <path d="M3.5 11.5a8.5 8.5 0 0 0 17 0M12 20v3" />
  </svg>,
  risovanie: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2C6.4 2 2 6.3 2 12s4.4 10 10 10c1.5 0 2.2-1.3 1.4-2.8-1.2-2.2.1-4.2 2.5-4.2H17c3 0 5-1.8 5-4.5C22 6 17.1 2 12 2Z" />
    <g fill="currentColor" stroke="none">
      <circle cx="7" cy="11" r="1.5" />
      <circle cx="11.5" cy="7.3" r="1.5" />
      <circle cx="16.6" cy="9.5" r="1.5" />
    </g>
  </svg>,
  robototekhnika: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="6.5" width="17" height="14" rx="4" />
    <path d="M12 6.5v-4H9M1 12v3m22-3v3M8.5 12v1m7-1v1M10 16.5h4" />
  </svg>,
  glove: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 16H5.5A3.5 3.5 0 0 1 2 12.5V11a3 3 0 0 1 4-2.8V7a4 4 0 0 1 4-4h5a5 5 0 0 1 5 5v3a7 7 0 0 1-2 5l-1 5H8l-1-5Zm0 0h11M6 8.2a3 3 0 0 1 2 2.8v2" />
  </svg>,
  puzzle: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 8h5V5.5a2.5 2.5 0 1 1 5 0V8h6v5h1.5a2.5 2.5 0 1 1 0 5H19v3h-6v-1.5a2.5 2.5 0 1 0-5 0V21H3z" />
  </svg>,
  theater: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 6c4 1.8 8 1.8 12 0v5c0 4-3 7.5-6 8-3-.5-6-4-6-8V6Zm12 9c1.2 1.8 2.4 2.7 4 3 2-.7 4-3.4 4-7V4c-2 .9-4.5 1.4-7 1M5 11h.7m4.6 0h.7m-5.2 3.4c1.4 1.4 3 1.4 4.4 0m7.5-5h1.3" />
  </svg>,
  code: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />
  </svg>,
  book: <svg className="cat-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 6v15M2 4h6a4 4 0 0 1 4 2 4 4 0 0 1 4-2h6v15h-6a4 4 0 0 0-4 2 4 4 0 0 0-4-2H2zM5 8h3m-3 4h3m8-4h3m-3 4h3" />
  </svg>,
};
