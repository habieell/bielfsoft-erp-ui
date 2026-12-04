// features/on-boarding/OnBoarding.tsx
'use client';

import OnboardingForm from './components/OnboardingForm';
import { UserPreview } from './components/UserPreview';
import LoadingState from './components/LoadingState';
import ErrorState from './components/ErrorState';
import { useOnboardingFlow } from './hooks/use-onboarding-flow';

export default function OnBoarding() {
  const { step, preview, submitNip, confirm, reset } = useOnboardingFlow();

  return (
    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
      {step === 'FORM' && <OnboardingForm onSubmit={submitNip} />}

      {step === 'LOADING' && <LoadingState />}

      {step === 'PREVIEW' && preview && <UserPreview data={preview} onConfirm={confirm} />}

      {step === 'ERROR' && (
        <ErrorState message="Data dengan NIP tersebut tidak ditemukan" onRetry={reset} />
      )}
    </div>
  );
}
