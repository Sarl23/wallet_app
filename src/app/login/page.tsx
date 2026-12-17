import { AuthForm } from "@/components/auth-form";
import { getSafeNextPath } from "@/lib/navigation";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next ? getSafeNextPath(next, "") : undefined;

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 p-6">
      <AuthForm mode="login" next={safeNext || undefined} />
    </main>
  );
}
