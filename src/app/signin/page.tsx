import type { Metadata } from "next";
import { SignIn } from "@/components/workflow/sign-in";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return <SignIn />;
}
