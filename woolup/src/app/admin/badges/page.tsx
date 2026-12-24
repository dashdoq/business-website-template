import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/ui/layout";
import { getSettings } from "@/server/settings";
import { saveBadgeRules } from "../actions";

export const metadata = { title: "Badge rules" };

export default async function BadgeRules() {
  const { badges } = await getSettings();
  return (
    <>
      <PageHeader title="Badge rules" description="These numbers are shown to makers and buyers on the badges page. Saving recalculates every shop." />
      <ActionForm action={saveBadgeRules} className="max-w-xl space-y-0">
        <Panel title="Top Rated Maker">
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField name="topRatedMinReviews" type="number" min={1} label="Reviews needed" defaultValue={badges.topRatedMinReviews} />
            <TextField name="topRatedMinAverage" type="number" min={1} max={5} step={0.1} label="Lowest average rating" defaultValue={badges.topRatedMinAverage} />
          </div>
        </Panel>
        <Panel title="Experienced Maker">
          <TextField name="experiencedMinSales" type="number" min={1} label="Completed orders needed" defaultValue={badges.experiencedMinSales} />
        </Panel>
        <SubmitButton pendingLabel="Recalculating…">Save rules</SubmitButton>
      </ActionForm>
    </>
  );
}
