import Link from "next/link";
import { logout } from "@/app/actions/auth";
import type { Profile } from "@/lib/types";

export function SiteHeader({ profile }: { profile: Profile }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-5">
          <Link
            href={profile.role === "admin" ? "/admin" : "/dashboard"}
            className="font-semibold text-slate-900 transition-colors hover:text-slate-600"
          >
            Wallet App
          </Link>
          {profile.role === "admin" && (
            <Link
              href="/admin/scan"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-900 transition-colors hover:bg-slate-100"
            >
              Scan card
            </Link>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <span>
            {profile.full_name || profile.email}
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              {profile.role}
            </span>
          </span>
          <form action={logout}>
            <button className="font-medium text-slate-900 underline transition-colors hover:text-slate-600">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
