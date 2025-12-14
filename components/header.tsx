"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@clerk/clerk-react";
import LanguageSwitcher from "@/components/language-switcher";

export default function Header() {
  const t = useTranslations();
  const { isSignedIn } = useAuth();

  const navLinks = [
    { href: "/", label: t("navigation.home") },
    { href: "/dream", label: t("navigation.dreamConsole"), needAuth: true },
  ];
  return (
    <header className="sticky top-0 z-30 w-full border-b border-white/10 bg-[#010a07]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 font-semibold tracking-[0.4em] text-[#c9ffe0] transition hover:text-white"
        >
          <span className="font-mono text-xs uppercase">
            {t("navigation.morpheus")}
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-white/70 sm:flex">
          {navLinks.map((link) =>
            link.needAuth && !isSignedIn ? null : (
              <Link
                key={link.href}
                href={link.href}
                className="uppercase tracking-[0.25em] transition hover:text-white"
              >
                {link.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-3">
          <LanguageSwitcher />

          <SignedOut>
            <div className="flex items-center gap-2">
              <SignInButton mode="modal">
                <button
                  className={buttonVariants({
                    variant: "ghost",
                    size: "sm",
                    className:
                      "uppercase tracking-[0.3em] border border-white/20 text-white/80",
                  })}
                >
                  {t("navigation.logIn")}
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  className={buttonVariants({
                    size: "sm",
                    className:
                      "uppercase tracking-[0.3em] shadow-[0_0_25px_rgba(0,255,65,0.35)]",
                  })}
                >
                  {t("navigation.join")}
                </button>
              </SignUpButton>
            </div>
          </SignedOut>

          <SignedIn>
            <div className="flex items-center gap-3">
              <Link
                href="/dream"
                className={buttonVariants({
                  variant: "subtle",
                  size: "sm",
                  className: "uppercase tracking-[0.3em]",
                })}
              >
                {t("navigation.launchConsole")}
              </Link>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox:
                      "h-9 w-9 border border-[#00ff41]/30 rounded-full bg-black/40",
                  },
                }}
              />
            </div>
          </SignedIn>
        </div>
      </div>
    </header>
  );
}
