import Link from 'next/link';

export function AppNav() {
  return (
    <header className="px-6 pt-6 md:px-10 md:pt-8">
      <Link href="/" translate="no" className="inline-flex min-h-11 items-center text-base font-medium">
        Thurowell
      </Link>
    </header>
  );
}
