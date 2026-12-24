"use client";

import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

export type GalleryImage = { url: string; alt: string };

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const { t } = useT();
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const current = images[index];
  const go = (step: number) => {
    setZoom(null);
    setIndex((i) => (i + step + images.length) % images.length);
  };
  if (!current) return <div className="aspect-4/5 rounded-xs bg-cream" />;
  const alt = current.alt || title;
  const iconButton = "grid size-12 place-items-center rounded-full bg-ivory/95 text-charcoal hover:bg-white";

  return (
    <div className="lg:grid lg:grid-cols-[5rem_1fr] lg:gap-4">
      <div
        className="relative lg:order-2"
        onTouchStart={(e) => (touch.current = e.touches[0]!.clientX)}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0]!.clientX - (touch.current ?? 0);
          if (images.length > 1 && Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
        }}
      >
        <button type="button" onClick={() => dialog.current?.showModal()} aria-label={t("Enlarge photo {number} of {total}", { number: index + 1, total: images.length })} className="relative block aspect-4/5 w-full cursor-zoom-in overflow-hidden rounded-xs bg-cream">
          <Image key={current.url} src={current.url} alt={alt} fill preload={index === 0} quality={85} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          <span aria-hidden className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-full bg-ivory/95"><ZoomIn className="size-5" strokeWidth={1.7} /></span>
        </button>
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-1 lg:mt-0 lg:flex-col lg:overflow-visible" aria-label={t("Photos")}>
          {images.map((image, i) => (
            <li key={image.url} className="shrink-0">
              <button type="button" onClick={() => setIndex(i)} aria-label={t("Show photo {number}", { number: i + 1 })} aria-current={i === index} className={cn("relative block aspect-4/5 w-18 overflow-hidden rounded-xs lg:w-20", i === index ? "ring-2 ring-charcoal ring-offset-2 ring-offset-ivory" : "opacity-75 hover:opacity-100")}>
                <Image src={image.url} alt="" fill sizes="5rem" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog
        ref={dialog}
        aria-label={t("Photos of {title}", { title })}
        onClose={() => setZoom(null)}
        onKeyDown={(e) => {
          if (images.length > 1 && e.key === "ArrowRight") go(1);
          if (images.length > 1 && e.key === "ArrowLeft") go(-1);
        }}
        className="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-charcoal p-0"
      >
        <button
          type="button"
          aria-label={zoom ? t("Zoom out") : t("Zoom in")}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            // Keyboard activation has no pointer position; zoom into the middle.
            setZoom(zoom ? null : { x: e.detail ? ((e.clientX - box.left) / box.width) * 100 : 50, y: e.detail ? ((e.clientY - box.top) / box.height) * 100 : 50 });
          }}
          onPointerMove={(e) => {
            if (!zoom || e.pointerType === "touch") return;
            const box = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 });
          }}
          className={cn("relative block h-full w-full", zoom ? "cursor-zoom-out" : "cursor-zoom-in")}
        >
          {/* Only loaded once the viewer opens. */}
          <Image src={current.url} alt={alt} fill loading="lazy" quality={85} sizes="200vw" className="object-contain transition-transform duration-200" style={zoom ? { transform: "scale(2.6)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
        </button>
        <form method="dialog" className="absolute top-4 right-4"><button className={iconButton} aria-label={t("Close")}><X className="size-5" /></button></form>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={t("Previous photo")} className={cn(iconButton, "absolute top-1/2 left-4 -translate-y-1/2")}><ChevronLeft className="size-6" /></button>
            <button type="button" onClick={() => go(1)} aria-label={t("Next photo")} className={cn(iconButton, "absolute top-1/2 right-4 -translate-y-1/2")}><ChevronRight className="size-6" /></button>
          </>
        )}
      </dialog>
    </div>
  );
}
