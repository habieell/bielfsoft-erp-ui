export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-99 flex items-center justify-center bg-black/80">
      {/* Modal container */}
      <div className="pointer-events-auto w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        {children}
      </div>
    </div>
  );
}
