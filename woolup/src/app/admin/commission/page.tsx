import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/layout";
import { commissionFor, formatMoney } from "@/lib/money";
import { getSettings } from "@/server/settings";
import { saveCommission } from "../actions";

export const metadata = { title: "Commission" };

export default async function Commission() {
  const { commerce } = await getSettings();
  const example = 8500;
  const fee = commissionFor(example, commerce.commissionBps);
  return (
    <>
      <PageHeader title="Commission" description="What woolup keeps from each sale. It is charged on the price and the delivery cost together." />
      <ActionForm action={saveCommission} className="max-w-md">
        <TextField name="percent" label="Commission in percent" inputMode="decimal" defaultValue={String(commerce.commissionBps / 100)} hint={`Now, on a sale of ${formatMoney(example)}, woolup keeps ${formatMoney(fee)} and the maker receives ${formatMoney(example - fee)}.`} />
        <TextField name="autoCompleteDays" type="number" min={1} max={90} label="Days until an order completes by itself" defaultValue={commerce.autoCompleteDays} hint="Counted from the day it was sent, if the buyer neither confirms nor reports a problem. The maker is paid when the order completes." />
        <SubmitButton>Save</SubmitButton>
      </ActionForm>
      <p className="mt-9 max-w-xl text-muted">EU rules (Regulation 2019/1150) require at least 15 days&apos; notice to business sellers before new terms apply. Tell makers before you raise the commission.</p>
    </>
  );
}
