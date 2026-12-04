'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  ChevronDown,
  Command,
  Files,
  Fingerprint,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Search,
  X,
} from 'lucide-react';
import { useAuthContext } from '@/auth/hooks';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import { canSeeNavItem, workspaceNavigation } from './navigation';
import { usePnpConfig } from './pnpConfig';

export default function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, contract, logout } = useAuthContext();
  const { role, positionLevel, isApprover } = usePermissionContext();
  const { config } = usePnpConfig();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpen(false);
    setSearch('');
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === 'Escape') {
        setOpen(false);
        setSearch('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visibleNavigation = useMemo(
    () => workspaceNavigation.filter((item) => canSeeNavItem(item, role, positionLevel)),
    [role, positionLevel]
  );

  const page = visibleNavigation.find((item) =>
    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
  );
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Pengguna';
  const positionTitle = contract?.position?.name || `Pejabat ${positionLevel}`;
  const unitName = contract?.department?.name || contract?.office?.name || 'Unit Operasional';

  const matches = visibleNavigation.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-shell">
      <a className="erp-skip" href="#main-content">
        Langsung ke konten
      </a>
      {open && (
        <button
          className="erp-overlay"
          aria-label="Tutup navigasi"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        className={`erp-sidebar ${open ? 'is-open' : ''}`}
        aria-label="Navigasi utama"
      >
        <Link href="/" className="erp-brand">
          <span className="erp-brand-icon">
            <Command size={22} />
          </span>
          <span>
            {config.app.appName}
            <span className="erp-brand-tag">{config.app.appTagline}</span>
          </span>
        </Link>
        <button className="erp-mobile-close" aria-label="Tutup menu" onClick={() => setOpen(false)}>
          <X size={20} />
        </button>
        <div className="erp-company">
          <span className="erp-company-icon">
            {(contract?.company?.name || config.app.companyLegalName || 'W').slice(0, 1)}
          </span>
          <span>
            <strong>{contract?.company?.name || config.app.companyLegalName}</strong>
            <small>{unitName}</small>
          </span>
          <ChevronDown size={14} />
        </div>
        <nav>
          {(['Ruang kerja', 'Modul bisnis', 'Manajemen'] as const).map((group) => {
            const groupItems = visibleNavigation.filter((item) => item.group === group);
            if (!groupItems.length) return null;
            return (
              <div className="erp-nav-group" key={group}>
                <p>{group}</p>
                {groupItems.map((item) => {
                  const active =
                    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`erp-nav-link ${active ? 'active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <item.icon size={18} />
                      <span>{item.label}</span>
                      {active && <span className="erp-nav-dot" />}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="erp-sidebar-bottom">
          <div className="erp-avatar">{name.charAt(0)}</div>
          <div>
            <strong>{name}</strong>
            <small>{positionTitle}</small>
            <div className="erp-role-pills">
              <span>{role}</span>
              <span>{positionLevel}</span>
            </div>
          </div>
          <button aria-label="Keluar dari akun" title="Keluar" onClick={logout}>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="erp-body">
        <header className="erp-topbar">
          <div className="erp-topbar-location">
            <button
              className="erp-mobile-toggle"
              aria-label="Buka navigasi"
              aria-expanded={open}
              aria-controls="workspace-navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <span className="erp-divider">/</span>
            <strong>{page?.label || 'Operasional'}</strong>
          </div>
          <div className="erp-topbar-identity">
            <span className="erp-badge success">{positionLevel}</span>
            <span className="erp-badge">{role}</span>
          </div>
          <div className="erp-global-search">
            <Search size={16} />
            <input
              ref={input}
              aria-label="Cari menu"
              placeholder="Cari menu atau modul…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <kbd>Ctrl K</kbd>
            {search && (
              <div className="erp-search-results">
                {matches.length ? (
                  matches.map((item) => (
                    <Link href={item.href} key={item.href}>
                      <item.icon size={16} />
                      {item.label}
                      <ArrowUpRight size={14} />
                    </Link>
                  ))
                ) : (
                  <p>Tidak ada menu yang cocok.</p>
                )}
              </div>
            )}
          </div>
          <Link className="erp-top-avatar" href="/setting" aria-label="Pengaturan akun">
            {name.charAt(0)}
          </Link>
        </header>
        <main id="main-content" className="erp-main">
          {children}
        </main>
        <footer className="erp-footer">
          <span>
            {config.app.appName} · {config.app.companyLegalName}
          </span>
          <span>
            {positionTitle} ({role} • {positionLevel})
          </span>
        </footer>

        {/* MOBILE BOTTOM NAVIGATION BAR (<= 768px) */}
        <nav className="erp-mobile-bottom-nav" aria-label="Navigasi cepat mobile">
          <Link href="/" className={pathname === '/' ? 'active' : ''}>
            <LayoutDashboard size={19} />
            <span>Ringkasan</span>
          </Link>
          <Link href="/absensi" className={pathname.startsWith('/absensi') ? 'active' : ''}>
            <Fingerprint size={19} />
            <span>Absensi</span>
          </Link>
          <Link
            href="/workspace/payroll"
            className={pathname.startsWith('/workspace/payroll') ? 'active' : ''}
          >
            <ReceiptText size={19} />
            <span>Slip Gaji</span>
          </Link>
          {isApprover ? (
            <Link
              href="/workspace/approvals"
              className={pathname.startsWith('/workspace/approvals') ? 'active' : ''}
            >
              <Inbox size={19} />
              <span>Persetujuan</span>
            </Link>
          ) : (
            <Link
              href="/workspace/requests"
              className={pathname.startsWith('/workspace/requests') ? 'active' : ''}
            >
              <Files size={19} />
              <span>Pengajuan</span>
            </Link>
          )}
          <button type="button" onClick={() => setOpen(true)} aria-label="Buka semua menu">
            <Menu size={19} />
            <span>Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
