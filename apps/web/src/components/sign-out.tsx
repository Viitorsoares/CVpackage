"use client";

import { SignOutButton } from "@clerk/nextjs";

export function SignOut() {
  return (
    <SignOutButton redirectUrl="/sign-in">
      <button
        type="button"
        className="w-full rounded-lg border border-white/25 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
      >
        Sair
      </button>
    </SignOutButton>
  );
}
