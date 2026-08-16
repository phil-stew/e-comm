"use client";

import Link from "next/link";
import {
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";

export default function Navbar() {
  const { isLoaded, isSignedIn } = useUser();

  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          Marketplace
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/">Browse</Link>
          {isLoaded && isSignedIn && (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <UserButton />
            </>
          )}
          {isLoaded && !isSignedIn && (
            <>
              <SignInButton mode="modal">
                <button className="cursor-pointer">Sign in</button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="cursor-pointer rounded bg-black text-white dark:bg-white dark:text-black px-3 py-1.5">
                  Sign up
                </button>
              </SignUpButton>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
