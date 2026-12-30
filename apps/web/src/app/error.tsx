"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap py-24"><h1 className="h-section">Something went wrong</h1><p className="mt-3 text-soft">Please try again. If it keeps happening, call us.</p><button className="btn-primary mt-6" onClick={reset}>Try again</button></div>;
}
