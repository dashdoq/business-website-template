import { notFound } from "next/navigation";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { contactMaker } from "../../../actions";

export const metadata = { title: "Contact the maker", robots: { index: false } };

export default async function ContactMaker({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ product?: string; kind?: string }> }) {
  const user = await requireUser();
  const { t } = await getT();
  const { product: productId, kind } = await searchParams;
  const seller = await db.sellerProfile.findFirst({ where: { slug: (await params).slug, status: "ACTIVE" } });
  if (!seller) notFound();
  const product = productId ? await db.product.findFirst({ where: { id: productId, sellerId: seller.id, status: "PUBLISHED" } }) : null;
  const custom = kind === "custom" && !!product?.acceptsCustom;
  return (
    <SimplePage
      title={custom ? t("Ask {shop} to knit it for you", { shop: seller.shopName }) : t("Write to {shop}", { shop: seller.shopName })}
      intro={product && <p>{t("About “{title}”", { title: product.title })}</p>}
    >
      {!user.emailVerifiedAt && <Notice tone="attention" className="mb-7">{t("Confirm your email address first, so the maker's answer reaches you. We sent you a link when you signed up.")}</Notice>}
      <ActionForm action={contactMaker}>
        <input type="hidden" name="sellerId" value={seller.id} />
        <input type="hidden" name="productId" value={product?.id ?? ""} />
        <input type="hidden" name="kind" value={custom ? "CUSTOM_REQUEST" : "QUESTION"} />
        <TextArea
          name="body"
          rows={7}
          maxLength={3000}
          label={custom ? t("What would you like?") : t("Your message")}
          hint={custom ? t("Mention the size, colours and when you need it. The maker tells you if it's possible and what it would cost.") : t("Pay through woolup only. Payments outside the site aren't protected.")}
        />
        <SubmitButton>{custom ? t("Send request") : t("Send message")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
