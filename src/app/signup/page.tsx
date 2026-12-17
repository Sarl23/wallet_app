import { AuthForm } from "@/components/auth-form";
import { getSafeNextPath } from "@/lib/navigation";

export const metadata = { title: "Sign up" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next ? getSafeNextPath(next, "") : undefined;

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 p-6">
      <AuthForm mode="signup" next={safeNext || undefined} />
    </main>
  );
}
