import DreamForm from "@/components/dream-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTranslations } from "next-intl/server";

export default async function DreamPage() {
  const t = await getTranslations();
  return (
    <main className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#010a07] px-4 py-16 text-white sm:px-8">
      <div className="absolute top-4 left-4 z-10">
        <Link href="/">
          <Button variant="ghost" size="lg">
            ← {t("dreamPage.home")}
          </Button>
        </Link>
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,255,65,0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,65,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,65,0.07)_1px,transparent_1px)] bg-size-[120px_120px]" />
      </div>
      <section className="relative mx-auto flex w-full max-w-5xl flex-col items-center gap-10 text-center">
        <div className="space-y-4">
          <p className="text-xs font-mono uppercase tracking-[0.75em] text-[#00ff41]/80">
            {t("dreamPage.morpheusAI")}
          </p>
          <h1 className="text-4xl font-semibold leading-tight text-[#e5ffee] sm:text-5xl">
            {t("dreamPage.heroTitle")}
          </h1>
          <p className="max-w-2xl text-base text-[#a7f4c4]/90">
            {t("dreamPage.heroDescription")}
          </p>
        </div>
        <DreamForm />
      </section>
    </main>
  );
}
