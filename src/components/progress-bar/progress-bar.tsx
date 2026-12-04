'use client';

import { ProgressProvider } from '@bprogress/next/app';

const ProgressBar = ({ children }: { children: React.ReactNode }) => {
  return (
    <ProgressProvider
      height="4px"
      color="#000000"
      options={{ showSpinner: false }}
      shallowRouting={true}
    >
      {children}
    </ProgressProvider>
  );
};

export default ProgressBar;
