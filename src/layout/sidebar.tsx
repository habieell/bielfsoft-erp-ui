'use client';

import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import gsap from 'gsap';
import { ChevronDown, Minus, X, LogOut, Settings } from 'lucide-react';

import { useIsOnboarding } from '@/features/on-boarding/hooks/use-is-onboarding';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import NavLink from '@/layout/nav-link';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import { useAuthContext } from '@/auth/hooks';
import { menuConfig, filterMenu, normalizeRole, type MenuGroup } from './sidebar.config';
import Avatar from '@/components/ui/Avatar';

export default function Sidebar() {
  // ===== hooks MUST be called unconditionally =====
  const { user, logout } = useAuthContext();
  const { can } = usePermissionContext();

  const pathName = usePathname();
  const router = useRouter();
  const isOnboarding = useIsOnboarding();

  const role = normalizeRole(user?.role);

  /* ================= DESKTOP (PERSIS LAMA) ================= */
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleDesktopSidebar = useCallback(() => {
    setIsSidebarOpen((v) => !v);

    const mainContent = document.getElementById('main-content');
    if (mainContent) mainContent.style.marginLeft = !isSidebarOpen ? '60px' : '260px';
  }, [isSidebarOpen]);

  /* ================= MOBILE (RIGHT DRAWER) ================= */
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const openMapRef = useRef<Record<string, HTMLDivElement | null>>({});

  const closeMobile = useCallback(() => {
    document.getElementById('mobile-overlay')?.classList.remove('open');
    document.getElementById('mobile-sidebar')?.classList.remove('open');
  }, []);

  // ====== Mobile: hanya satu grup terbuka ======
  const [openKey, setOpenKey] = useState<string | null>(null);

  const collapseNode = useCallback((el: HTMLDivElement) => {
    gsap.killTweensOf(el);
    const h = el.scrollHeight;
    gsap.fromTo(
      el,
      { height: h, opacity: 1 },
      { height: 0, opacity: 0.6, duration: 0.22, ease: 'power2.in' }
    );
  }, []);

  const expandNode = useCallback((el: HTMLDivElement) => {
    gsap.killTweensOf(el);
    const h = el.scrollHeight;
    gsap.fromTo(
      el,
      { height: 0, opacity: 0 },
      {
        height: h,
        opacity: 1,
        duration: 0.28,
        ease: 'power2.out',
        onComplete: () => {
          el.style.height = 'auto';
        },
      }
    );
  }, []);

  const toggleGroup = useCallback(
    (key: string) => {
      const newKey = openKey === key ? null : key;

      if (openKey && openKey !== key) {
        const prev = openMapRef.current[openKey];
        if (prev) collapseNode(prev);
      }

      const node = openMapRef.current[key];
      if (node) {
        if (newKey === key) {
          expandNode(node);
          node.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          collapseNode(node);
        }
      }
      setOpenKey(newKey);
    },
    [openKey, collapseNode, expandNode]
  );

  const menus = useMemo(() => {
    if (isOnboarding || !role) return [];
    return filterMenu(menuConfig, user, can);
  }, [isOnboarding, role, user, can]);

  const profileName =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
    user?.nickname ||
    user?.name ||
    'User';

  const profileEmail = user?.auth?.email || user?.email || '-';
  const profilePhoto = user?.photo_url || '/images/avatar.svg';

  // Animasi buka/tutup panel mobile via MutationObserver (class "open")
  useEffect(() => {
    const panelEl = document.getElementById('mobile-sidebar');
    if (!panelEl) return;

    if (overlayRef.current) overlayRef.current.style.display = 'none';
    if (panelRef.current) panelRef.current.style.display = 'none';

    const syncHam = (checked: boolean) => {
      const ham = document.getElementById('ham-toggle') as HTMLInputElement | null;
      if (ham) ham.checked = checked;
    };

    const animateOpen = () => {
      if (!overlayRef.current || !panelRef.current) return;

      overlayRef.current.style.display = 'block';
      panelRef.current.style.display = 'block';
      syncHam(true);

      gsap.killTweensOf([overlayRef.current, panelRef.current, listRef.current?.children]);

      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.22, ease: 'power1.out' }
      );

      gsap.fromTo(
        panelRef.current,
        { x: '18%', opacity: 0 },
        { x: '0%', opacity: 1, duration: 0.28, ease: 'power2.out' }
      );

      if (listRef.current?.children?.length) {
        gsap.fromTo(
          Array.from(listRef.current.children),
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, stagger: 0.03, delay: 0.04, ease: 'power2.out' }
        );
      }
    };

    const animateClose = () => {
      if (!overlayRef.current || !panelRef.current) return;

      gsap.killTweensOf([overlayRef.current, panelRef.current]);

      gsap
        .timeline()
        .to(panelRef.current, { x: '18%', opacity: 0, duration: 0.2, ease: 'power2.in' })
        .to(
          overlayRef.current,
          {
            opacity: 0,
            duration: 0.18,
            ease: 'power1.in',
            onComplete: () => {
              if (overlayRef.current) overlayRef.current.style.display = 'none';
              if (panelRef.current) panelRef.current.style.display = 'none';
              syncHam(false);
            },
          },
          '<'
        );
    };

    const mo = new MutationObserver(() => {
      if (panelEl.classList.contains('open')) animateOpen();
      else animateClose();
    });
    mo.observe(panelEl, { attributes: true, attributeFilter: ['class'] });

    return () => mo.disconnect();
  }, []);

  // Close mobile saat route berubah
  useEffect(() => {
    closeMobile();
  }, [pathName, closeMobile]);

  /* ========== EARLY RETURNS (SAFE) ========== */
  if (isOnboarding) return null;

  if (!role) {
    return (
      <>
        <div id="mobile-overlay" ref={overlayRef} className="fixed inset-0 z-40 hidden lg:hidden" />
        <Card className="fixed top-0 -left-65 z-30 h-screen w-65 rounded-none lg:top-16 lg:left-0 lg:h-[calc(100vh-64px)]" />
      </>
    );
  }

  return (
    <>
      {/* ================= MOBILE OVERLAY ================= */}
      <div
        id="mobile-overlay"
        ref={overlayRef}
        className="fixed inset-0 z-70 hidden bg-black/50 lg:hidden"
        onClick={closeMobile}
      />

      {/* ================= MOBILE RIGHT DRAWER ================= */}
      <div
        id="mobile-sidebar"
        ref={panelRef}
        className="pointer-events-none fixed inset-0 z-71 hidden lg:hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="pointer-events-none absolute inset-0 flex justify-end">
          <div className="pointer-events-auto flex h-dvh w-[78vw] max-w-90 flex-col bg-white shadow-2xl">
            {/* header */}
            <div className="shrink-0 px-5 pt-5 pb-4">
              <div className="flex items-start justify-between gap-3">
                <Link
                  href="/"
                  onClick={() => closeMobile()}
                  className="inline-flex min-w-0 items-center gap-3"
                >
                  <Avatar src={profilePhoto} alt={profileName} size={45} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-base font-semibold text-black">{profileName}</div>
                    <div className="truncate text-xs text-gray-700">{profileEmail}</div>
                  </div>
                </Link>

                <Button
                  type="button"
                  variant="outline-general"
                  className="h-10 w-10 shrink-0 rounded-full p-0"
                  onClick={closeMobile}
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="mt-4 h-px w-full bg-gray-300" />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
              <ul ref={listRef} className="flex flex-col gap-2 py-1">
                {menus.map((m, idx) => {
                  if (m.type === 'header') return null;

                  if (m.type === 'item') {
                    return (
                      <li key={`mi-${idx}`}>
                        <button
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-black hover:bg-gray-200"
                          onClick={() => {
                            closeMobile();
                            router.push(m.href);
                          }}
                        >
                          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gray-200 text-black">
                            {m.icon}
                          </span>
                          <span className="min-w-0 truncate">{m.label}</span>
                        </button>
                      </li>
                    );
                  }

                  const g = m as MenuGroup;
                  const gKey = `mg-${idx}`;
                  const isOpen = openKey === gKey;

                  return (
                    <li key={gKey} className="rounded-2xl">
                      <button
                        type="button"
                        onClick={() => toggleGroup(gKey)}
                        className="flex w-full items-center justify-between rounded-2xl px-3 py-3 text-left hover:bg-gray-200"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gray-200 text-black">
                            {g.icon}
                          </span>
                          <span className="min-w-0 truncate text-sm font-semibold text-black">
                            {g.label}
                          </span>
                        </div>

                        <ChevronDown
                          className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <div
                        ref={(el) => {
                          openMapRef.current[gKey] = el;
                        }}
                        style={{ height: 0, overflow: 'hidden' }}
                        className="pr-2 pl-14"
                      >
                        {!!g.children?.length && (
                          <div className="pb-2">
                            <ul className="flex flex-col gap-1">
                              {g.children?.map((c, cIdx) => (
                                <li key={`mc-${idx}-${cIdx}`}>
                                  <button
                                    onClick={() => {
                                      closeMobile();
                                      router.push(c.href);
                                    }}
                                    className="w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-200"
                                  >
                                    {c.label}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}

                {/* ===== MOBILE ONLY: SETTINGS (/setting) ===== */}
                <li className="pt-1">
                  <div className="my-1 h-px w-full bg-gray-200" />
                  <button
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-black hover:bg-gray-200"
                    onClick={() => {
                      closeMobile();
                      router.push('/setting');
                    }}
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gray-200 text-black">
                      <Settings className="size-4.5" />
                    </span>
                    <span className="min-w-0 truncate">Setting</span>
                  </button>
                </li>
              </ul>
            </div>

            <div className="shrink-0 px-5 pt-3 pb-[calc(18px+env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="black"
                className="h-12 w-full rounded-full text-sm font-semibold"
                onClick={async () => {
                  closeMobile();
                  await logout();
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP SIDEBAR (KIRI) — PERSIS LAYOUT LAMA ================= */}
      <Card
        id="sidebar"
        className={`sidebar fixed top-0 -left-65 z-40 hidden h-screen w-65 flex-col rounded-none transition-all duration-300 lg:top-16 lg:left-0 lg:flex lg:h-[calc(100vh-64px)] ${
          isSidebarOpen ? 'closed' : ''
        }`}
      >
        <button
          type="button"
          onClick={toggleDesktopSidebar}
          className="absolute -top-3.5 -right-2.5 hidden size-6 place-content-center rounded-full border border-gray-300 bg-white text-black lg:grid"
          aria-label="Toggle sidebar"
        >
          <ChevronDown className={`h-4 w-4 rotate-90 ${isSidebarOpen ? 'hidden' : 'block'}`} />
          <ChevronDown className={`h-4 w-4 -rotate-90 ${isSidebarOpen ? 'block' : 'hidden'}`} />
        </button>

        <Accordion
          type="single"
          defaultValue={pathName}
          collapsible
          className="sidemenu grow overflow-x-hidden overflow-y-auto px-2.5 pt-2.5 pb-10 transition-all"
          key={pathName}
        >
          {menus.map((menu, idx) => {
            if (menu.type === 'header') {
              return (
                <h3
                  key={`h-${idx}`}
                  className="menu-header mt-2.5 rounded-lg bg-gray-400 px-5 py-2.5 text-xs font-semibold whitespace-nowrap text-black uppercase"
                >
                  <span>{menu.label}</span>
                  <Minus className="text-gray hidden h-4 w-5" />
                </h3>
              );
            }

            if (menu.type === 'item') {
              return (
                <NavLink key={`i-${idx}`} href={menu.href} className="nav-link" isAccordion={false}>
                  {menu.icon}
                  <span>{menu.label}</span>
                </NavLink>
              );
            }

            const g = menu as MenuGroup;
            return (
              <AccordionItem key={`g-${idx}`} value={`group-${idx}`} className="p-0 shadow-none">
                <AccordionTrigger className="nav-link trigger">
                  {g.icon}
                  <span>{g.label}</span>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="submenu space-y-2 pr-0 pl-12">
                    {g.children?.map((child, cIdx) => (
                      <li key={`c-${idx}-${cIdx}`}>
                        <NavLink href={child.href} className="mr-5" isAccordion>
                          {child.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </Card>
    </>
  );
}
