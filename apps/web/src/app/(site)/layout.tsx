import { auth } from "@clerk/nextjs/server";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

/** Páginas públicas (apresentação, legais e contato): sem login, com cabeçalho e rodapé do site. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader signedIn={Boolean(userId)} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
