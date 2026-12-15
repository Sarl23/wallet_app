import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 p-6">
      <AuthForm mode="signup" />
    </main>
  );
}
