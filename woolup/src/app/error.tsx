"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { useT } from "@/i18n/client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useT();
  return (
    <Container className="py-24">
      <div className="max-w-xl">
        <h1 className="text-title">{t("Something got tangled")}</h1>
        <p className="mt-4 text-lg text-muted">{t("This page couldn't be loaded because of a problem on our side. Nothing you entered elsewhere is lost.")}</p>
        <Button className="mt-8" onClick={reset}>{t("Try again")}</Button>
        {error.digest && <p className="mt-6 text-sm text-muted">{t("If you contact us, mention this reference: {digest}", { digest: error.digest })}</p>}
      </div>
    </Container>
  );
}
