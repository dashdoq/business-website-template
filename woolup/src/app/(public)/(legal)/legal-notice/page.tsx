import type { Metadata } from "next";
import { LegalPage } from "@/components/site/simple-page";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Legal notice" };

export default function LegalNoticePage() {
  const c = company();
  return (
    <LegalPage title="Legal notice" updated="Who runs this website">
      <p>
        <strong>{c.name}</strong>
        <br />
        {c.address}
      </p>
      <p>
        Company registration: {c.registration}
        <br />
        VAT number: {c.vatId}
        <br />
        Email: {c.email}
      </p>
      <h2>Contact point under the Digital Services Act</h2>
      <p>Authorities and users can reach us directly at {c.email}, in English.</p>
    </LegalPage>
  );
}
