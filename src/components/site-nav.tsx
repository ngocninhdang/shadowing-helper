"use client";

import Link from "next/link";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";

export function SiteNav({ trailing }: { trailing?: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <header className="w-full border-b border-[color:var(--border)]">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center gap-4">
        <Link href="/" className="text-[17px] font-semibold tracking-tight">
          Shadowing Helper
        </Link>
        {trailing}
        <div className="ml-auto flex items-center gap-3">
          {!isLoaded ? null : isSignedIn ? (
            <>
              <Link
                href="/dashboard"
                className="text-[14px] text-[color:var(--foreground)] hover:text-[color:var(--accent)]"
              >
                Tiến độ
              </Link>
              <UserButton appearance={{ elements: { avatarBox: "w-8 h-8" } }} />
            </>
          ) : (
            <SignInButton mode="modal">
              <button className="btn-pill btn-primary h-9 px-4 text-[14px]">
                Đăng nhập
              </button>
            </SignInButton>
          )}
        </div>
      </div>
    </header>
  );
}
