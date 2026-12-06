/** Line icons for the dashboards (sidebar, overview tiles). 1.8px strokes, drawn inline. */
type P = { size?: number; className?: string };
const svg = (d: React.ReactNode) =>
  function Icon({ size = 18, className = "" }: P) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        {d}
      </svg>
    );
  };

export const HomeIcon = svg(<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5" />);
export const BoardIcon = svg(
  <>
    <rect x="3" y="4" width="5" height="16" rx="1.5" />
    <rect x="10" y="4" width="5" height="11" rx="1.5" />
    <rect x="17" y="4" width="4" height="7" rx="1.5" />
  </>,
);
export const BellIcon = svg(
  <path d="M4 18h16M6 18v-5a6 6 0 0112 0v5M12 4v3" />,
);
export const HistoryIcon = svg(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4l3 2" />
  </>,
);
export const CupNavIcon = svg(
  <>
    <path d="M5 8h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5z" />
    <path d="M16 9h2a2 2 0 010 4h-2M7 4v2M11 3v3" />
  </>,
);
export const TagIcon = svg(
  <>
    <path d="M3 12V4h8l10 10-8 8z" />
    <circle cx="7.5" cy="8" r="1.2" />
  </>,
);
export const PhotoIcon = svg(
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M21 16l-5-5-8 8" />
  </>,
);
export const ReceiptIcon = svg(
  <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
);
export const ChartIcon = svg(<path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />);
export const PeopleIcon = svg(
  <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20a6 6 0 0112 0M16 5.5a3 3 0 010 5.5M21 20a5 5 0 00-4-4.9" />
  </>,
);
export const ChatIcon = svg(<path d="M4 5h16v11H9l-5 4z" />);
export const GearIcon = svg(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
  </>,
);
export const ListIcon = svg(
  <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
);
export const HourglassIcon = svg(
  <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9" />,
);
export const CheckCircleIcon = svg(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </>,
);
export const FlameIcon = svg(
  <path d="M12 21a6 6 0 006-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 006 6z" />,
);
export const SumIcon = svg(<path d="M17 5H7l6 7-6 7h10" />);

export const PersonIcon = svg(
  <>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20a7 7 0 0114 0" />
  </>,
);
export const GlobeIcon = svg(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
  </>,
);
export const SignOutIcon = svg(
  <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
);

/** The icon for a dashboard link, chosen by where it goes. */
export function iconForHref(href: string) {
  if (/kitchen/.test(href)) return BellIcon;
  if (/order-history/.test(href)) return HistoryIcon;
  if (/staff\/orders|owner\/board/.test(href)) return BoardIcon;
  if (/owner\/orders/.test(href)) return ListIcon;
  if (/menu/.test(href)) return CupNavIcon;
  if (/categories/.test(href)) return TagIcon;
  if (/gallery/.test(href)) return PhotoIcon;
  if (/transactions/.test(href)) return ReceiptIcon;
  if (/reports/.test(href)) return ChartIcon;
  if (/owner\/staff/.test(href)) return PeopleIcon;
  if (/customers/.test(href)) return ChatIcon;
  if (/settings/.test(href)) return GearIcon;
  if (/audit/.test(href)) return HistoryIcon;
  return HomeIcon;
}
