// features/on-boarding/components/ErrorState.tsx
'use client';

export default function ErrorState({
  message = 'NIP tidak ditemukan',
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-8 text-center">
      {/* Icon */}
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
        !
      </div>

      {/* Message */}
      <div>
        <p className="text-sm font-semibold text-gray-900">Terjadi kesalahan</p>
        <p className="text-xs text-gray-500">{message}</p>
      </div>

      {/* Action */}
      <button
        onClick={onRetry}
        className="rounded-md bg-black px-4 py-2 text-sm text-white hover:bg-black/90"
      >
        Coba lagi
      </button>
    </div>
  );
}
