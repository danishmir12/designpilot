import Link from "next/link";
export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div><p className="font-medium">Not found</p><Link href="/" className="mt-2 inline-block text-ink-2 underline">Back to dashboard</Link></div>
    </div>
  );
}
