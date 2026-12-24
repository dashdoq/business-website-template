"use client";

import { ChevronLeft, ChevronRight, ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import { useFormState } from "./form";
import { uploadPhoto } from "./photo-field";

export type Photo = { key: string; alt: string; width: number; height: number };

/**
 * Several photos in a chosen order. The first one is the main photo. Dragging works, and so
 * do the arrow buttons, for keyboards and phones. The value is submitted as JSON.
 */
export function PhotosField({ name, label, hint, defaultValue = [], max, visibility = "public", ordered = true }: { name: string; label: string; hint?: string; defaultValue?: Photo[]; max: number; visibility?: "public" | "private"; ordered?: boolean }) {
  const { t } = useT();
  const id = useId();
  const { state } = useFormState();
  const [photos, setPhotos] = useState(defaultValue);
  const [uploading, setUploading] = useState(0);
  const [problem, setProblem] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const error = problem || state.errors?.[name];

  const move = (from: number, to: number) =>
    setPhotos((list) => {
      if (to < 0 || to >= list.length || from === to) return list;
      const next = [...list];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  const add = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name));
    const room = max - photos.length;
    setProblem(images.length > room ? t("You can add up to {max} photos.", { max }) : "");
    setUploading((n) => n + Math.min(images.length, room));
    // One at a time: phone photos are large and the order stays the one people picked.
    for (const file of images.slice(0, Math.max(room, 0))) {
      try {
        const { key, width, height } = await uploadPhoto(file, { visibility }, t("The upload failed. Try again in a moment."));
        setPhotos((list) => [...list, { key, width, height, alt: "" }]);
      } catch (e) {
        setProblem(`${file.name}: ${e instanceof Error ? e.message : t("The upload failed. Try again in a moment.")}`);
      }
      setUploading((n) => n - 1);
    }
  };

  const current = photos.find((p) => p.key === selected);
  const tool = "grid size-9 place-items-center rounded-xs bg-ivory/95 hover:bg-white disabled:opacity-40";
  return (
    <fieldset
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        void add([...e.dataTransfer.files]);
      }}
    >
      <legend className="mb-1 font-semibold">{label}</legend>
      {hint && <p id={`${id}-hint`} className="mb-3 text-[0.9375rem] text-muted">{hint}</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li
            key={p.key}
            draggable={ordered}
            onDragStart={() => setDragged(i)}
            onDragEnter={() => {
              if (dragged === null || dragged === i) return;
              move(dragged, i);
              setDragged(i);
            }}
            onDragOver={(e) => dragged !== null && e.preventDefault()}
            onDragEnd={() => setDragged(null)}
            className={cn("relative aspect-4/5 overflow-hidden rounded-xs bg-cream", ordered && "cursor-grab", dragged === i && "opacity-50", ordered && i === 0 && "ring-3 ring-terracotta ring-offset-2 ring-offset-ivory")}
          >
            <Image src={mediaUrl(p.key)} alt={p.alt || t("Photo {number}", { number: i + 1 })} fill unoptimized={visibility === "private"} sizes="14rem" className="object-cover" draggable={false} />
            {ordered && i === 0 && <span className="absolute top-2 left-2 rounded-xs bg-terracotta px-2 py-0.5 text-sm font-semibold text-white">{t("Main photo")}</span>}
            <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
              {ordered ? (
                <span className="flex gap-1">
                  <button type="button" className={tool} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={t("Move photo {number} forward", { number: i + 1 })}><ChevronLeft className="size-5" /></button>
                  <button type="button" className={tool} disabled={i === photos.length - 1} onClick={() => move(i, i + 1)} aria-label={t("Move photo {number} back", { number: i + 1 })}><ChevronRight className="size-5" /></button>
                </span>
              ) : <span />}
              <button type="button" className={tool} onClick={() => setPhotos((list) => list.filter((x) => x.key !== p.key))} aria-label={t("Remove photo {number}", { number: i + 1 })}><Trash2 className="size-4.5" /></button>
            </div>
            {ordered && (
              <span className="absolute top-2 right-2 flex flex-col items-end gap-1">
                {i > 0 && <button type="button" onClick={() => move(i, 0)} className="rounded-xs bg-ivory/95 px-2 py-1 text-sm hover:bg-white">{t("Make main")}</button>}
                <button type="button" onClick={() => setSelected(selected === p.key ? null : p.key)} aria-pressed={selected === p.key} className="rounded-xs bg-ivory/95 px-2 py-1 text-sm hover:bg-white">{p.alt ? t("Edit description") : t("Describe")}</button>
              </span>
            )}
          </li>
        ))}
        {photos.length < max && (
          <li>
            <label className="flex aspect-4/5 cursor-pointer flex-col items-center justify-center gap-2 rounded-xs border-2 border-dashed border-[#a4937a] p-3 text-center hover:bg-cream has-focus-visible:outline-2 has-focus-visible:outline-moss">
              <ImagePlus className="size-7" strokeWidth={1.5} aria-hidden />
              <span aria-live="polite">{uploading > 0 ? t("Uploading {count}…", { count: uploading }) : t("Add photos")}</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/heic,image/avif"
                className="sr-only"
                aria-describedby={`${id}-hint ${id}-error`}
                aria-invalid={!!error}
                onChange={(e) => {
                  void add([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
            </label>
          </li>
        )}
      </ul>
      {current && (
        <label className="mt-4 block max-w-lg">
          <span className="mb-1.5 block font-semibold">{t("What does photo {number} show?", { number: photos.indexOf(current) + 1 })}</span>
          <input className="field" maxLength={200} value={current.alt} placeholder={t("Grey cardigan with wooden buttons, seen from the front")} onChange={(e) => setPhotos((list) => list.map((p) => (p.key === current.key ? { ...p, alt: e.target.value } : p)))} />
          <span className="mt-1.5 block text-[0.9375rem] text-muted">{t("Read aloud to people who can't see the photo. It also helps search engines.")}</span>
        </label>
      )}
      <input type="hidden" name={name} value={JSON.stringify(photos)} />
      <p id={`${id}-error`} aria-live="polite" className={cn("mt-2 text-[0.9375rem] font-medium text-danger", !error && "hidden")}>{error}</p>
    </fieldset>
  );
}
