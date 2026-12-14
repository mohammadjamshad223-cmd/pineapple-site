import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <h1 className="text-4xl font-extrabold">Page not found</h1>
      <p className="mt-3 text-muted">That page moved or never existed.</p>
      <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-dark">Home</Link><Link href="/book/" className="btn-primary">Book now</Link></div>
    </div>
  );
}
