"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return <Link href={href} aria-current={active ? "page" : undefined}
    className={`block rounded-md border-l-2 px-3 py-2 text-sm font-medium ${active
      ? "border-blue-700 bg-blue-50 text-blue-700"
      : "border-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"}`}>{children}</Link>;
}
