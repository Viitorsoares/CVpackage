import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return <SignIn fallbackRedirectUrl="/home" />;
}
