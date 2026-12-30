const shapes = {
  heart: 'M20.8 5.7a5.7 5.7 0 0 0-8.8.6 5.7 5.7 0 0 0-8.8-.6C-1 11 5 16 12 21c7-5 13-10 8.8-15.3Z',
  gallery: 'M3 7h14v14H3zM7 3h14v14M4 18l5-5 3 3 2-2 3 3M13 10h.1',
  next: 'M9 5l7 7-7 7',
  arrow: 'M4 12h16m-7-7 7 7-7 7', back: 'M20 12H4m7 7-7-7 7-7', down: 'M12 4v16m-7-7 7 7 7-7',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  time: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2', check: 'm4 12 5 5L20 6',
  filters: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  sort: 'M7 4v16m0 0-4-4m4 4 4-4m3-12h7m-7 5h5m-5 5h3', diagonal: 'M6 18 18 6M8 6h10v10',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5M8 10.5h5',
  users: 'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2M18 4a4 4 0 0 1 0 7m1 4q3 1 3 5',
};

export function Icon({ name, className = 'line-icon' }: { name: keyof typeof shapes; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[name]} /></svg>;
}

export function Chevron() {
  return <svg viewBox="0 0 16 10" aria-hidden="true"><path d="M1 1L8 8L15 1" fill="none" stroke="#16564e" strokeWidth="2" /></svg>;
}
