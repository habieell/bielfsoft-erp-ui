import { useState, useEffect } from 'react';
import { useGetUserOneByNip } from '@/api/employee';
import { setDevPositionLevel } from '@/utils/dev-position-cookie';

type Step = 'FORM' | 'LOADING' | 'PREVIEW' | 'ERROR';

export function useOnboardingFlow() {
  // 1️⃣ state nip
  const [nip, setNip] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('FORM');
  const { user, userLoading, userError } = useGetUserOneByNip(nip ?? undefined);

  // 3️⃣ submit hanya set state
  const submitNip = (value: string) => {
    setNip(value);
    setStep('LOADING');
  };

  useEffect(() => {
    if (!nip) return;

    if (userLoading) return;

    if (userError || !user) {
      setStep('ERROR');
      return;
    }

    setStep('PREVIEW');
  }, [nip, user, userLoading, userError]);

  const confirm = () => {
    if (!user) return;
    setDevPositionLevel(user?.position_level?.name);
    window.location.replace('/');
  };

  const reset = () => {
    setNip(null);
    setStep('FORM');
  };

  return {
    step,
    preview: user,
    submitNip,
    confirm,
    reset,
  };
}
