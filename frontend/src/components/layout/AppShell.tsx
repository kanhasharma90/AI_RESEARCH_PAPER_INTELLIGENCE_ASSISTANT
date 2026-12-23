import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  X,
} from "lucide-react";
import { ApiStatus } from "./ApiStatus";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/library", label: "Library", icon: BookOpen, end: false },
  { to: "/chat", label: "Chat", icon: MessageSquareText, end: false },
  { to: "/search", label: "Search", icon: Search, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

function LogoMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="size-7 shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="var(--color-accent)" />
      <path
        d="M10 9h9l4 4v10H10z"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M13 17h7M13 20.5h5" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? "bg-accent-soft text-accent-ink"
      : "text-muted hover:bg-canvas hover:text-ink"
  }`;

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5" aria-label="Paper Intelligence home">
            <LogoMark />
            <span className="text-[0.9375rem] font-semibold tracking-tight">
              Paper Intelligence
            </span>
          </NavLink>

          <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <ApiStatus />
            <button
              type="button"
              className="rounded-md p-2 text-muted hover:bg-canvas md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Primary"
            className="border-t border-line bg-surface px-4 py-2 md:hidden"
          >
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
