// features/on-boarding/components/LoadingState.tsx
'use client';

export default function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-8">
      {/* Spinner */}
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-black" />

      {/* Text */}
      <div className="text-center">
        <p className="text-sm font-medium text-gray-900">Memeriksa data Anda</p>
        <p className="text-xs text-gray-500">Mohon tunggu sebentar…</p>
      </div>
    </div>
  );
}
