import Link from "next/link";

export default function PageHeader({
  title,
  subtitle,
  settingsLink,
}: {
  title: string;
  subtitle?: string;
  settingsLink?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-blue-500 to-blue-800 px-5 pb-7 pt-6 text-white">
      <div className="pointer-events-none absolute -right-2 top-4 flex">
        <div className="h-10 w-10 rounded-full bg-white/15" />
        <div className="-ml-4 h-14 w-14 rounded-full bg-white/20" />
        <div className="-ml-5 h-8 w-8 rounded-full bg-white/25" />
      </div>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="pointer-events-none absolute bottom-1 right-6 h-9 w-9 text-white/25"
      >
        <path d="M3 12c4-5 10-7 15-5-1 2-1 3 2 3-3 0-3 1-2 3-5 2-11 0-15-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h1 className="relative max-w-[80%] text-2xl font-bold">{title}</h1>
      {subtitle && <p className="relative max-w-[80%] mt-0.5 text-sm text-blue-100">{subtitle}</p>}
      {settingsLink && (
        <Link
          href="/settings"
          aria-label="Settings"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
            <circle cx="12" cy="12" r="3" />
            <path
              d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-1.7-1l-.4-2.4H9.9l-.4 2.4a7.5 7.5 0 0 0-1.7 1l-2.3-.9-2 3.4L5.5 11a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 1.7 1l.4 2.4h4.2l.4-2.4a7.5 7.5 0 0 0 1.7-1l2.3.9 2-3.4-2-1.5Z"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      )}
    </div>
  );
}
