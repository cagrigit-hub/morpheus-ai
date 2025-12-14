import PillChoice from "@/components/pill-choice";
import { type Id } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTranslations } from "next-intl/server";

type ChoicePageProps = {
  params: Promise<{ dreamId: string }>;
};

export default async function ChoicePage({ params }: ChoicePageProps) {
  const t = await getTranslations();
  const { dreamId } = await params;

  return (
    <main className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#02060a] px-4 py-16 text-white sm:px-8">
      <div className="absolute top-4 left-4 z-10">
        <Link href="/">
          <Button variant="ghost" size="lg">
            ← {t("choicePage.home")}
          </Button>
        </Link>
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,102,255,0.25),transparent_55%)]" />
        <div className="absolute inset-y-0 left-0 right-0 bg-[linear-gradient(120deg,rgba(0,255,65,0.18),transparent_40%),linear-gradient(-120deg,rgba(0,102,255,0.18),transparent_40%)] opacity-50" />
      </div>
      <section className="relative mx-auto flex w-full max-w-5xl flex-col gap-12">
        <PillChoice dreamId={dreamId as Id<"dream">} />
      </section>
    </main>
  );
}
