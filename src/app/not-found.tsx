import Link from "next/link";

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found"
      className="mx-auto max-w-page px-gutter py-section"
    >
      <div className="max-w-measure">
        <h1 id="not-found" className="text-display font-bold">
          We can&apos;t find that page
        </h1>
        <p className="mt-stack text-lead">
          The link may be out of date, or the address may have a typo.
        </p>
        <ul className="mt-stack flex flex-col gap-tight">
          <li>
            <Link href="/" className="inline-flex min-h-touch items-center underline">
              Go to the home page
            </Link>
          </li>
          <li>
            <Link
              href="/classes"
              className="inline-flex min-h-touch items-center underline"
            >
              See all our classes
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
