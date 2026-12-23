'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const DESIGNS = [
  { href: '/designs/my-colors', name: 'My colors' },
  { href: '/designs/deep-ocean', name: 'Deep ocean' },
  { href: '/designs/warm-dark', name: 'Warm dark' },
];

/** Comparison control only. It is not part of any of the designs. */
export default function DesignSwitcher() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Compare designs"
      className="relative z-20 flex h-11 justify-center gap-2 bg-black text-sm text-neutral-400"
    >
      {DESIGNS.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className="flex items-center px-3 transition-colors duration-300 hover:text-neutral-100 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-4 focus-visible:outline-neutral-100 aria-[current]:text-neutral-100"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
