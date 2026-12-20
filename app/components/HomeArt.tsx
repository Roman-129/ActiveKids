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
};
