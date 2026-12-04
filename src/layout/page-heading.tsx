import React from 'react';

interface PageHeadingProps {
  heading?: string;
  title?: string;
  description?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
}

const PageHeading = ({
  heading,
  title,
  description,
  eyebrow = 'BIELSOFT ERP',
  action,
  className,
}: PageHeadingProps) => {
  const displayTitle = heading || title;
  if (!displayTitle) return null;

  return (
    <div
      className={`mb-5 flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-end sm:justify-between ${className || ''}`}
    >
      <div className="min-w-0">
        <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-emerald-800 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {eyebrow}
        </div>
        <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {displayTitle}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
};

export default PageHeading;
