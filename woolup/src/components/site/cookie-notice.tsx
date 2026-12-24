"use client";

import { useSyncExternalStore } from "react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";

export type Consent = "all" | "essential";
const KEY = "woolup.consent";
const CHANGED = "woolup:consent";

const read = (): Consent | null => {
  const value = localStorage.getItem(KEY);
  return value === "all" || value === "essential" ? value : null;
};
const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGED, notify);
  return () => window.removeEventListener(CHANGED, notify);
};

export function setConsent(value: Consent | null) {
  if (value) localStorage.setItem(KEY, value);
  else localStorage.removeItem(KEY);
  // Withdrawing consent removes what it allowed us to keep.
  if (value !== "all") localStorage.removeItem("woolup.recent");
  window.dispatchEvent(new Event(CHANGED));
}

/** `undefined` while rendering on the server, `null` when nobody chose yet. */
export const useConsent = (): Consent | null | undefined => useSyncExternalStore(subscribe, read, () => undefined);

export function CookieNotice() {
  const { t } = useT();
  const consent = useConsent();
  if (consent !== null) return null;
  return (
    <section aria-label={t("Cookie choices")} className="fixed inset-x-3 bottom-3 z-50 rounded-md bg-white p-5 shadow-2xl ring-1 ring-line sm:left-auto sm:max-w-md">
      <h2 className="font-sans text-lg font-bold">{t("May we remember what you looked at?")}</h2>
      <p className="mt-1.5 text-[0.9688rem] text-muted">
        {t("Your cart and login need essential cookies. With your permission we also keep your recently viewed pieces, on this device only. We don't use advertising cookies.")}{" "}
        <Link href="/cookies" className="link">
          {t("Read more")}
        </Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => setConsent("essential")}>
          {t("Essential only")}
        </Button>
        <Button variant="secondary" onClick={() => setConsent("all")}>
          {t("Allow")}
        </Button>
      </div>
    </section>
  );
}

export function CookieSettings() {
  const { t } = useT();
  const consent = useConsent();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4">
      <Button variant="secondary" onClick={() => setConsent(null)} disabled={!consent}>
        {t("Change my choice")}
      </Button>
      <span className="text-muted" aria-live="polite">
        {consent === "all" ? t("You allow recently viewed pieces.") : consent === "essential" ? t("You allow essential cookies only.") : t("You haven't chosen yet.")}
      </span>
    </div>
  );
}
