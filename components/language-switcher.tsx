"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Globe } from "lucide-react";

type Locale = "en" | "tr";

export default function LanguageSwitcher() {
  const t = useTranslations("languages");
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  const switchLocale = (locale: Locale) => {
    startTransition(() => {
      // Set cookie and reload page
      document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000`;
      window.location.reload();
    });
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-md border border-white/20 bg-transparent px-3 py-2 text-sm text-white/80 transition hover:border-white/40 hover:text-white"
        disabled={isPending}
      >
        <Globe className="h-4 w-4" />
        <span className="hidden sm:inline">{t("switchLanguage")}</span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full z-20 mt-2 min-w-[150px] overflow-hidden rounded-md border border-white/20 bg-[#010a07] shadow-lg">
            <button
              onClick={() => switchLocale("en")}
              className="w-full px-4 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {t("en")}
            </button>
            <button
              onClick={() => switchLocale("tr")}
              className="w-full px-4 py-2 text-left text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {t("tr")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
