"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import { buttonClass, Button } from "./button";
import { useFormState } from "./form";

export type UploadedPhoto = { key: string; width: number; height: number; url: string };

/** Sends one photo and returns where it is stored. Throws with a message people can act on. */
export async function uploadPhoto(file: File, options: { visibility?: "public" | "private"; scope?: "site" } = {}, fallback = "The upload failed. Try again in a moment."): Promise<UploadedPhoto> {
  const body = new FormData();
  body.set("file", file);
  body.set("visibility", options.visibility ?? "public");
  if (options.scope) body.set("scope", options.scope);
  const response = await fetch("/api/uploads", { method: "POST", body });
  const result = await response.json().catch(() => ({ error: fallback }));
  if (!response.ok) throw new Error(result.error ?? fallback);
  return result;
}

/** A single picture in a form, such as a profile photo or a cover. */
export function PhotoField({ name, label, hint, defaultValue, shape = "wide", scope }: { name: string; label: string; hint?: string; defaultValue?: string | null; shape?: "wide" | "round"; scope?: "site" }) {
  const { t } = useT();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { state } = useFormState();
  const error = problem || state.errors?.[name];

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem("");
    try {
      setKey((await uploadPhoto(file, { scope }, t("The upload failed. Try again in a moment."))).key);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : t("The upload failed. Try again in a moment."));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      <div className="flex flex-wrap items-center gap-5">
        <span className={cn("relative block overflow-hidden bg-cream", shape === "round" ? "size-24 rounded-full" : "aspect-[3/1] w-80 max-w-full rounded-xs")}>
          {key && <Image src={mediaUrl(key)} alt="" fill sizes="20rem" className="object-cover" />}
        </span>
        <div className="flex gap-4">
          <label htmlFor={id} className={buttonClass({ variant: "secondary", size: "sm" }, "cursor-pointer has-focus-visible:outline-2")}>
            {busy ? t("Uploading…") : key ? t("Replace photo") : t("Choose photo")}
            <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" className="sr-only" disabled={busy} onChange={(e) => choose(e.target.files?.[0])} />
          </label>
          {key && <Button variant="quiet" size="sm" onClick={() => setKey("")}>{t("Remove")}</Button>}
        </div>
      </div>
      <input type="hidden" name={name} value={key} />
      {hint && <p className="mt-1.5 text-[0.9375rem] text-muted">{hint}</p>}
      <p aria-live="polite" className={cn("mt-1.5 text-[0.9375rem] font-medium text-danger", !error && "hidden")}>{error}</p>
    </div>
  );
}
