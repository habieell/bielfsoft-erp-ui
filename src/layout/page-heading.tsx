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
  eyebrow = 'MODUL OPERASIONAL ENTERPRISE',
  action,
  className,
}: PageHeadingProps) => {
  const displayTitle = heading || title;
  if (!displayTitle) return null;

  return (
    <div className={`erp-page-title ${className || ''}`} style={{ marginBottom: 16 }}>
      <div>
        <span className="erp-eyebrow">{eyebrow}</span>
        <h1>{displayTitle}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
};

export default PageHeading;
