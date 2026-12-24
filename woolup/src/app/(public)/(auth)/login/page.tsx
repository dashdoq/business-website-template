import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Link } from "@/components/link";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { getCurrentUser, safeNext } from "@/server/auth";
import { canSeeMarketplace } from "@/server/launch";
import { login } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Log in"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const { t, path } = await getT();
  const { next, reset } = await searchParams;
  if (await getCurrentUser()) redirect(path(safeNext(next)));
  return (
    <SimplePage title={t("Log in")} className="max-w-md">
      {reset && <Notice tone="good" className="mb-7">{t("Your new password is saved. Log in with it.")}</Notice>}
      <ActionForm action={login}>
        <input type="hidden" name="next" value={next ?? ""} />
        <TextField name="email" type="email" label={t("Email address")} autoComplete="email" required />
        <TextField name="password" type="password" label={t("Password")} autoComplete="current-password" required />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SubmitButton>{t("Log in")}</SubmitButton>
          <Link href="/forgot-password" className="link">
            {t("Forgot your password?")}
          </Link>
        </div>
      </ActionForm>
      {(await canSeeMarketplace()) && (
        <p className="mt-10 border-t border-line pt-6">
          {t("New to woolup?")}{" "}
          <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link font-semibold">
            {t("Create an account")}
          </Link>
        </p>
      )}
    </SimplePage>
  );
}
