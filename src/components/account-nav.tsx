"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AccountNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="mt-6">
      <ul className="flex gap-6 overflow-x-auto text-[0.9375rem]">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="nav-link inline-block py-1" aria-current={pathname === i.href ? "page" : undefined}>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
