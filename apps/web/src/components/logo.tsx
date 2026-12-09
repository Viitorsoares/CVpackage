import Image from "next/image";

type LogoProps = { tone?: "dark" | "light" };

/** Marca: logo de fundo transparente + nome. "light" é para fundos escuros (texto branco). */
export function Logo({ tone = "dark" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-xl font-semibold ${tone === "light" ? "text-white" : "text-ink"}`}>
      <Image src="/cvpackage-logo.png" alt="" width={824} height={560} priority className="h-8 w-auto" />
      CVpackage
    </span>
  );
}
