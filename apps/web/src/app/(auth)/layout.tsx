import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { AuthAside } from "@/components/auth-aside";
import { Logo } from "@/components/logo";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (userId) redirect("/home");

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <AuthAside />
      <main className="flex flex-col items-center justify-center gap-8 px-6 py-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-[26rem]">{children}</div>
      </main>
    </div>
  );
}
