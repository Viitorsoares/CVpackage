"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ApiUser } from "@/lib/api-client";
import { Avatar } from "./avatar";
import { Logo } from "./logo";
import { SignOut } from "./sign-out";

const icons = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z",
  briefcase:
    "M9 3h6a1 1 0 0 1 1 1v2h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4V4a1 1 0 0 1 1-1Z",
  user: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8 9a8 8 0 0 1 16 0H4Z",
  coins:
    "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3ZM4 9.5c1.6 1.2 4.7 1.8 8 1.8s6.4-.6 8-1.8V12c0 1.7-3.6 3-8 3s-8-1.3-8-3V9.5Zm0 6c1.6 1.2 4.7 1.8 8 1.8s6.4-.6 8-1.8V18c0 1.7-3.6 3-8 3s-8-1.3-8-3v-2.5Z",
};

const items = [
  { href: "/home", label: "Visão geral", icon: icons.home },
  { href: "/profile", label: "Meu currículo", icon: icons.user },
  { href: "/jobs", label: "Vagas", icon: icons.briefcase },
  { href: "/credits", label: "Créditos", icon: icons.coins },
];

export function Sidebar({ user, balance }: { user: ApiUser | null; balance: number | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink px-5 py-3 lg:hidden">
        <Logo tone="light" />
        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-white hover:bg-white/10"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink px-4 py-6 text-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-2">
          <Logo tone="light" />
        </div>

        <nav aria-label="Principal" className="mt-10 flex-1 space-y-1">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                  <path d={item.icon} />
                </svg>
                {item.label}
                {item.href === "/credits" && balance !== null && (
                  <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold tabular-nums">
                    <span className="sr-only">Saldo: </span>
                    {balance}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/15 pt-4">
          {user && (
            <div className="flex items-center gap-3 px-1">
              <Avatar name={user.name} email={user.email} imageUrl={user.imageUrl} size={36} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name ?? "Minha conta"}</p>
                <p className="truncate text-xs text-white/60">{user.email}</p>
              </div>
            </div>
          )}
          <SignOut />
        </div>
      </aside>
    </>
  );
}
