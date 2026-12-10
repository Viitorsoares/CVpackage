import { auth } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { UUID } from "@/lib/action-helpers";
import { serverEnv } from "@/lib/env";

/**
 * Ponte de download: o token do Clerk só existe no servidor, então o navegador pede
 * o arquivo aqui e repassamos à API. Quem decide se pode baixar (liberação) é a API.
 *   GET /resumes/:id/download?format=pdf|docx
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const format = request.nextUrl.searchParams.get("format");

  if (!UUID.test(id) || (format !== "pdf" && format !== "docx")) {
    return new NextResponse("Link de download inválido.", { status: 400 });
  }

  const { getToken } = await auth();
  const token = await getToken();
  if (!token) return NextResponse.redirect(new URL("/sign-in", request.url));

  const response = await fetch(`${serverEnv.API_URL}/api/resumes/${id}/export?format=${format}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!response.ok) {
    // 402 (não liberado) ou 404: volta para a página do currículo, que mostra o estado certo.
    if (response.status === 402 || response.status === 404) {
      return NextResponse.redirect(new URL(`/resumes/${id}`, request.url));
    }
    console.error(`Falha ao exportar currículo (${response.status}).`);
    return new NextResponse("Não foi possível gerar o arquivo. Tente novamente em instantes.", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new NextResponse(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "attachment",
      "Cache-Control": "private, no-store",
    },
  });
}
