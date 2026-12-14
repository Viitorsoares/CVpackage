import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return <SignUp fallbackRedirectUrl="/home" />;
}
