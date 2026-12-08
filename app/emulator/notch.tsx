export default function Notch() {
  return (
    <div className="relative flex h-10 items-center justify-between px-6 pt-2 text-sm font-semibold text-black">
      <span>12:13</span>
      <div className="absolute left-1/2 top-0 h-6 w-32 -translate-x-1/2 rounded-b-2xl bg-black" />
      <div className="flex items-center gap-1.5">
        {/* signal */}
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="black">
          <rect x="2" y="13" width="3" height="7" rx="1" />
          <rect x="7" y="9" width="3" height="11" rx="1" />
          <rect x="12" y="5" width="3" height="15" rx="1" />
          <rect x="17" y="2" width="3" height="18" rx="1" />
        </svg>
        {/* wifi */}
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="black">
          <path d="M12 18a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 12 18Zm0-5a7 7 0 0 1 5 2.1l-1.6 1.6a4.7 4.7 0 0 0-6.8 0L7 15.1A7 7 0 0 1 12 13Zm0-5a12 12 0 0 1 8.5 3.5l-1.6 1.6a9.7 9.7 0 0 0-13.8 0L3.5 11.5A12 12 0 0 1 12 8Z" />
        </svg>
        {/* battery */}
        <svg viewBox="0 0 28 14" className="h-4 w-7" fill="none">
          <rect x="1" y="1" width="23" height="12" rx="3" stroke="black" strokeWidth="1.5" />
          <rect x="3" y="3" width="17" height="8" rx="1.5" fill="black" />
          <rect x="25" y="4.5" width="2" height="5" rx="1" fill="black" />
        </svg>
      </div>
    </div>
  );
}