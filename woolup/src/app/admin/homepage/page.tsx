import { Link } from "@/components/link";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/ui/layout";
import { PhotoField } from "@/components/ui/photo-field";
import { getSettings } from "@/server/settings";
import { saveHomepage } from "../actions";

export const metadata = { title: "Homepage" };

export default async function Homepage() {
  const { home } = await getSettings();
  return (
    <>
      <PageHeader title="Homepage" description={<>Texts and the main picture of the marketplace homepage. Choose what is shown further down under <Link href="/admin/products" className="link">Products</Link>, <Link href="/admin/makers" className="link">Makers</Link> and <Link href="/admin/collections" className="link">Collections</Link>.</>} />
      <ActionForm action={saveHomepage} className="max-w-2xl space-y-0">
        <Panel title="Top of the page">
          <div className="space-y-6">
            <TextField name="heroTitle" label="Title" defaultValue={home.heroTitle} maxLength={90} />
            <TextArea name="heroText" label="Text" rows={2} defaultValue={home.heroText} maxLength={240} />
            <PhotoField name="heroImage" label="Picture" scope="site" defaultValue={home.heroImage} hint="At least 2000 pixels wide. Text covers the left side on large screens. Remove it to go back to the standard picture." />
          </div>
        </Panel>
        <Panel title="Maker story">
          <div className="space-y-6">
            <TextField name="storyTitle" label="Title" defaultValue={home.storyTitle} maxLength={90} />
            <TextArea name="storyText" label="Text" rows={3} defaultValue={home.storyText} maxLength={400} />
          </div>
        </Panel>
        <SubmitButton>Save homepage</SubmitButton>
      </ActionForm>
    </>
  );
}
