import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApiError, apiFetch, type ApiPayment } from "@/lib/api-client";
import { getAuthToken } from "@/lib/current-user";
import { PixPayment } from "../../_components/pix-payment";

export const metadata: Metadata = { title: "Pagamento via Pix" };

export default async function PixPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await getAuthToken();
  if (!token) redirect("/sign-in");

  let payment: ApiPayment;
  try {
    payment = (await apiFetch<{ payment: ApiPayment }>(`/api/payments/${encodeURIComponent(id)}`, token)).payment;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  return (
    <>
      <Link href="/credits" className="text-sm font-medium text-cobalt hover:underline">← Créditos</Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Pagamento via Pix</h1>
      <div className="mt-8">
        <PixPayment initial={payment} />
      </div>
    </>
  );
}
