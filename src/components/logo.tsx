import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <svg width="32" height="32" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient
            id="shareboard-logo-gradient"
            x1="0"
            y1="0"
            x2="40"
            y2="40"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#ec4899" />
            <stop offset="1" stopColor="#fb923c" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#shareboard-logo-gradient)" />
        <rect x="9" y="9" width="11" height="11" rx="3" fill="white" />
        <rect x="22" y="9" width="9" height="11" rx="3" fill="white" fillOpacity="0.85" />
        <rect x="9" y="22" width="9" height="9" rx="3" fill="white" fillOpacity="0.85" />
        <rect x="20" y="22" width="11" height="9" rx="3" fill="white" />
      </svg>
      <span className="text-lg font-bold tracking-tight text-white">
        ShareBoard
      </span>
    </Link>
  );
}