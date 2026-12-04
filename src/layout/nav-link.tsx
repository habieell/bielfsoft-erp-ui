'use client';

import { cn } from '@/utils/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface IProp {
  className?: string;
  href: string;
  active?: string;
  target?: string;
  targetPath?: string;
  rel?: string;
  children: React.ReactNode;
  onClick?: () => void;
  isAccordion?: boolean;
  isSubAccordion?: boolean;
  isProfessionalPlanRoute?: boolean;
}

export default function NavLink({
  className,
  href,
  target,
  rel,
  children,
  onClick,
  targetPath,
  isAccordion,
  isSubAccordion,
}: IProp) {
  const pathName = usePathname();

  const isExactActive = pathName === href;
  const isChildActive = !!targetPath && pathName.startsWith(targetPath) && pathName !== href;

  return (
    <Link
      href={href}
      target={target}
      rel={rel}
      className={cn(
        'nav-item nav-link',
        {
          // 🔥 HANYA item yang benar-benar match yang active
          active: isExactActive && !isAccordion && !isSubAccordion,

          // 🔥 Submenu yang active
          'sub-menu-active': isExactActive && (isAccordion || isSubAccordion),

          // 🔥 Parent hanya OPEN, bukan active
          'menu-open': isChildActive && isAccordion,
        },
        className
      )}
      onClick={onClick}
    >
      {children}

      {isAccordion && (
        <div className="absolute top-3 -left-5 flex flex-col items-center gap-1">
          <div
            className={cn('size-1.25 rounded-full bg-gray-700/50', isExactActive && 'bg-primary')}
          />
          <div className="h-7 w-px rounded-full bg-gray-300" />
        </div>
      )}

      {isSubAccordion && (
        <div className="absolute top-3 -left-4 flex flex-col items-center gap-1">
          <div
            className={cn('size-1.25 rounded-full bg-gray-700/50', isExactActive && 'bg-primary')}
          />
          <div className="h-6 w-px rounded-full bg-gray-300" />
        </div>
      )}
    </Link>
  );
}
