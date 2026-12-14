// Small inline icons (no external icon service: the old site loaded icons from 3 third-party hosts).
type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24" };
export const Phone = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>);
export const Arrow = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><path d="M5 12h14M13 6l6 6-6 6"/></svg>);
export const Pin = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>);
export const Clock = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>);
export const Check = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><path d="M20 6 9 17l-5-5"/></svg>);
export const Star = ({ className = "h-4 w-4" }: P) => (<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>);
export const Menu = ({ className = "h-5 w-5" }: P) => (<svg {...base} className={className} aria-hidden><path d="M4 7h16M4 12h16M4 17h16"/></svg>);
export const Close = ({ className = "h-5 w-5" }: P) => (<svg {...base} className={className} aria-hidden><path d="M18 6 6 18M6 6l12 12"/></svg>);
export const Calendar = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>);
export const Lock = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>);
export const Back = ({ className = "h-4 w-4" }: P) => (<svg {...base} className={className} aria-hidden><path d="M15 18l-6-6 6-6"/></svg>);
