"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons: Record<string, string> = {
  "/dashboard": "M3 10 12 3l9 7v11h-7v-7h-4v7H3Z",
  "/invoices": "M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6M9 12h4",
  "/clients": "M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 20c0-8 16-8 16 0M18 5q5 3 0 6M19 15q3 1 3 4",
  "/budgets": "M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4",
  "/expenses": "M3 6h18v13H3ZM3 10h18M7 15h3",
  "/settings/company": "M3 21h18M6 21V3h12v18M10 7h4M10 11h4M10 21v-6h4v6",
  "/settings/billing": "M3 8l9-5 9 5-9 5ZM3 12l9 5 9-5M3 16l9 5 9-5",
  "/settings/account": "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 19c1-7 13-7 14 0",
  "/admin/users": "M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM9 11l2 2 4-4",
};

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return <Link href={href} aria-current={active ? "page" : undefined}
    className={`flex min-h-11 items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm font-medium ${active
      ? "border-blue-700 bg-blue-50 text-blue-700"
      : "border-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"}`}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[href]} /></svg>
    {children}
  </Link>;
}
