import Link from "next/link";
import { Plane, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
          <Plane className="w-10 h-10 text-white/20" />
        </div>
        <p className="font-mono text-brand-400 text-6xl font-bold mb-4">404</p>
        <h1 className="font-display text-2xl font-bold mb-2">Page not found</h1>
        <p className="text-white/40 mb-8">This flight route doesn't exist.</p>
        <Link href="/search" className="btn-primary inline-flex items-center gap-2">
          <Home className="w-4 h-4" />
          Back to Search
        </Link>
      </div>
    </div>
  );
}
