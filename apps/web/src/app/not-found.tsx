import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-28"><h1 className="h-section">We can't find that page</h1><p className="mt-3 text-soft">The link may be old or mistyped.</p><Link href="/" className="btn-primary mt-6">Go to the home page</Link></div>;
}
