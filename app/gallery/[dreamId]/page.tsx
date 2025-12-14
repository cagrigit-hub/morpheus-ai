import SketchCarousel from "@/components/sketch-carousel";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { type Id } from "@/convex/_generated/dataModel";
import { getTranslations } from "next-intl/server";

type GalleryPageProps = {
  params: Promise<{ dreamId: string }>;
};

export default async function GalleryPage({ params }: GalleryPageProps) {
  const t = await getTranslations();
  const { dreamId } = await params;
  return (
    <div className="min-h-screen bg-[#010807] text-white">
      <div className="relative isolate">
        <div className="pointer-events-none absolute inset-0 opacity-50">
          <div className="absolute -top-40 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#00ff41]/20 blur-[140px]" />
          <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[#040f0b] via-transparent to-transparent" />
          <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-[#040f0b] via-transparent to-transparent" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
          <div className="absolute top-4 left-4 z-10">
            <Link href="/">
              <Button variant="ghost" size="lg">
                ← {t("galleryPage.home")}
              </Button>
            </Link>
          </div>
          <div className="mb-12 space-y-3 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-[#00ff41]/80">
              {t("galleryPage.publicGallery")}
            </p>
            <h1 className="text-4xl font-semibold text-white">
              {t("galleryPage.dreamSketchCarousel")}
            </h1>
            <p className="text-white/70">
              {t("galleryPage.carouselDescription")}
            </p>
          </div>
          <SketchCarousel dreamId={dreamId as Id<"dream">} />
        </div>
      </div>
    </div>
  );
}
