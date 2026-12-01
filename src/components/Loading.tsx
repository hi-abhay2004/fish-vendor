export default function Loading({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-800" />
      {label && <p className="text-sm text-gray-400">{label}</p>}
    </div>
  );
}
