'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';

type Props = {
  show?: boolean;
  minDuration?: number;
};

export default function SplashScreen({ show = true, minDuration = 900 }: Props) {
  const [visible, setVisible] = useState(show);
  const [hide, setHide] = useState(false);

  useEffect(() => {
    if (!show) return setVisible(false);
    setVisible(true);
    const t = setTimeout(() => setHide(true), minDuration);
    return () => clearTimeout(t);
  }, [show, minDuration]);

  // lakukan fade-out lalu remove dari DOM
  useEffect(() => {
    if (!hide) return;
    const t = setTimeout(() => setVisible(false), 320);
    return () => clearTimeout(t);
  }, [hide]);

  if (!visible) return null;

  return (
    <div
      className={clsx(
        'jkerp-splash fixed inset-0 z-[9999] grid place-items-center bg-white transition-opacity duration-300',
        hide && 'opacity-0'
      )}
      aria-label="Loading"
      role="status"
    >
      <div className="as-loader">
        <span>
          <span />
          <span />
          <span />
          <span />
        </span>
        <div className="base">
          <span />
          <div className="face" />
        </div>
      </div>
      <div className="longfazers">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
