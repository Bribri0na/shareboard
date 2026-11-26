import Link from "next/link";
import { createClient } from "@/lib/supabase/server-client";
import { logOut } from "@/actions/log-out";

export default async function NavBar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("users")
        .select("username")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const username = profile?.username ?? "";
  const initial = username.charAt(0).toUpperCase() || "?";

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 text-white">
      <div className="flex items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="flex items-center gap-2">
          {/* Logo: four rounded tiles, like an image grid */}
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <rect x="0" y="0" width="13" height="13" rx="4" fill="#f43f5e" />
            <rect x="15" y="0" width="13" height="13" rx="4" fill="#fb923c" />
            <rect x="0" y="15" width="13" height="13" rx="4" fill="#facc15" />
            <rect x="15" y="15" width="13" height="13" rx="4" fill="#a855f7" />
          </svg>
          <span className="text-lg font-bold text-white">ShareBoard</span>
        </Link>

        <nav className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          {user ? (
            <>
              <Link
                href="/posts/new"
                className="rounded-full bg-white px-4 py-1.5 font-semibold text-zinc-900 hover:bg-zinc-200"
              >
                Create post
              </Link>
              <form action={logOut}>
                <button
                  type="submit"
                  className="rounded-full px-3 py-1.5 hover:bg-white/10 hover:text-white"
                >
                  Log out
                </button>
              </form>
              <Link
                href="/profile"
                className="ml-2 flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 hover:bg-white/20"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-xs font-bold text-white">
                  {initial}
                </span>
                <span className="text-sm font-semibold text-white">
                  {username}
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-full px-3 py-1.5 hover:bg-white/10 hover:text-white"
              >
                Log in
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-full bg-white px-4 py-1.5 font-semibold text-zinc-900 hover:bg-zinc-200"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}