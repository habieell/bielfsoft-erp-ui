'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, UserCog } from 'lucide-react';
import { useIsOnboarding } from '@/features/on-boarding/hooks/use-is-onboarding';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePathname } from 'next/navigation';
import { useAuthContext } from '@/auth/hooks';
import Avatar from '@/components/ui/Avatar';

/* =========================
   HAMBURGER (scoped styles)
========================= */
function MobileHamburger() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const panel = document.getElementById('mobile-sidebar');
    if (!panel) return;
    const mo = new MutationObserver(() => {
      if (!inputRef.current) return;
      inputRef.current.checked = panel.classList.contains('open');
    });
    mo.observe(panel, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const mm = window.matchMedia('(min-width: 1024px)');
    const close = () => {
      if (mm.matches) {
        document.getElementById('mobile-sidebar')?.classList.remove('open');
        document.getElementById('mobile-overlay')?.classList.remove('open');
        if (inputRef.current) inputRef.current.checked = false;
      }
    };
    mm.addEventListener('change', close);
    return () => mm.removeEventListener('change', close);
  }, []);

  const toggle = () => {
    document.getElementById('mobile-sidebar')?.classList.toggle('open');
    document.getElementById('mobile-overlay')?.classList.toggle('open');
  };

  return (
    <label className="a-ham inline-flex lg:hidden" aria-label="Buka menu">
      <input id="ham-toggle" ref={inputRef} type="checkbox" onChange={toggle} />
      <svg viewBox="0 0 32 32" className="a-svg">
        <path
          className="a-line a-topbottom"
          d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
        />
        <path className="a-line" d="M7 16 27 16" />
      </svg>

      <style jsx>{`
        .a-ham {
          cursor: pointer;
        }
        .a-ham input {
          display: none;
        }
        .a-svg {
          height: 2.25rem;
          transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1);
        }
        .a-line {
          fill: none;
          stroke: #111827;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-width: 3;
          transition:
            stroke-dasharray 600ms cubic-bezier(0.4, 0, 0.2, 1),
            stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1);
        }
        .a-topbottom {
          stroke-dasharray: 12 63;
        }
        .a-ham input:checked + .a-svg {
          transform: rotate(-45deg);
        }
        .a-ham input:checked + .a-svg .a-topbottom {
          stroke-dasharray: 20 300;
          stroke-dashoffset: -32.42;
        }
      `}</style>
    </label>
  );
}

const Header = () => {
  // ===== ALL hooks first (no early return before this) =====
  const pathName = usePathname();
  const isOnboarding = useIsOnboarding();

  const { logout, user } = useAuthContext();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  // ===== SAFE early return AFTER hooks =====
  if (isOnboarding) return null;

  return (
    <header className="fixed inset-x-0 top-0 z-30 bg-white/95 px-3 py-3 shadow-sm backdrop-blur lg:px-5">
      <div className="flex w-full items-center justify-between gap-4">
        <Link href="/" className="inline-flex items-center">
          <Image
            src="/branding/jkerp-logo.png"
            width={128}
            height={32}
            alt="Logo"
            className="h-7 w-auto"
            priority
          />
        </Link>

        <div className="ml-auto inline-flex items-center gap-3 sm:gap-5">
          <div className="hidden lg:block">
            <DesktopProfileMenu
              displayName={user?.first_name?.trim() || 'User'}
              photo={user?.photo_url || '/images/avatar.svg'}
              pathName={pathName}
              onLogout={handleLogout}
              isLoggingOut={isLoggingOut}
            />
          </div>

          {/* MOBILE PROFILE MENU */}
          <div className="lg:hidden">
            <DropdownMenu>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="min-w-45 space-y-1 rounded-lg p-1.5 text-sm font-medium"
              >
                <DropdownMenuItem className="p-0">
                  <Link
                    href="/setting"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-black"
                  >
                    <UserCog className="size-4" /> Profile
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem className="text-danger p-0" onClick={handleLogout}>
                  <span className="flex items-center gap-2 rounded-lg px-3 py-2">
                    <LogOut className="size-4" />
                    {isLoggingOut ? 'Logging out...' : 'Sign out'}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile hamburger */}
          <MobileHamburger />
        </div>
      </div>
    </header>
  );
};

function DesktopProfileMenu({
  displayName,
  photo,
  pathName,
  onLogout,
  isLoggingOut,
}: {
  displayName: string;
  photo: string;
  pathName: string;
  onLogout: () => void;
  isLoggingOut: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className="group flex cursor-pointer items-center gap-2.5 rounded-lg [&[data-state=open]>button>svg]:rotate-180">
          <Avatar
            src={photo}
            alt="Profile Img"
            size={40}
            className="shrink-0 ring-1 ring-gray-200"
          />
          <div className="hidden min-w-0 space-y-0.5 lg:block">
            <h5 className="line-clamp-1 text-[11px]/3 font-medium text-zinc-600">
              Welcome back 👋
            </h5>
            <h2 className="line-clamp-1 text-sm font-semibold text-black">{displayName}</h2>
          </div>
          <button
            type="button"
            aria-label="Toggle profile menu"
            className="mt-auto -ml-1 text-black transition group-hover:opacity-70"
          >
            <ChevronDown className="h-4 w-4 shrink-0 duration-300" />
          </button>
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="min-w-50 space-y-1 rounded-lg p-1.5 text-sm font-medium"
      >
        <DropdownMenuItem className="p-0">
          <Link
            href="/setting"
            className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
              pathName === '/setting' ? 'bg-gray-200 text-black' : ''
            }`}
          >
            <UserCog className="size-4.5" /> Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem className="text-danger p-0" onClick={onLogout}>
          <span className="flex items-center gap-2 rounded-lg px-3 py-2">
            <LogOut className="size-4.5" /> {isLoggingOut ? 'Logging out...' : 'Sign out'}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default Header;
