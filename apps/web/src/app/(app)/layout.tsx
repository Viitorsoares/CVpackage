import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getWallet } from "@/lib/credits";
import { getCurrentUser } from "@/lib/current-user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const [user, wallet] = await Promise.all([getCurrentUser(), getWallet()]);

  return (
    <div className="min-h-screen">
      <Sidebar user={user} balance={wallet?.balance ?? null} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
      </div>
    </div>
  );
}
