import React from 'react';

interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export const Separator: React.FC<SeparatorProps> = ({
  orientation = 'horizontal',
  className = '',
}) => {
  if (orientation === 'horizontal') {
    return <hr className={`my-4 border-t border-gray-200 dark:border-gray-700 ${className}`} />;
  }

  // vertical separator
  return (
    <div className={`mx-4 h-full border-l border-gray-200 dark:border-gray-700 ${className}`} />
  );
};
