import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { TextField } from "@/components/ui/form";
import { Notice, PageHeader, Panel, Status } from "@/components/ui/layout";
import { env } from "@/lib/env";
import { getSettings } from "@/server/settings";
import { setLaunch } from "../actions";

export const metadata = { title: "Launch controls" };

export default async function LaunchControls() {
  const { launch } = await getSettings();
  const forced = env().LAUNCH_MODE;
  const live = launch.mode === "live";
  return (
    <>
      <PageHeader title="Launch controls" description="woolup has two phases. In the first, visitors can only learn about it and register as a maker. In the second, the marketplace is open to everyone." />
      {forced && (
        <Notice tone="attention" title="Fixed by the server" className="mb-9">
          LAUNCH_MODE is set to “{forced}”, which overrides the switch below. Remove the variable and restart the app to control the phase from here.
        </Notice>
      )}
      <Panel title="Who can see the marketplace" description={<>Now: <Status tone={live ? "good" : "attention"}>{live ? "Open to everyone" : "Pre-launch"}</Status></>}>
        {live ? (
          <ConfirmButton action={setLaunch} fields={{ mode: "prelaunch" }} disabled={!!forced} variant="danger" size="md" label="Close the marketplace" title="Close the marketplace?" body="Visitors go back to the pre-launch page and can't buy anything or open their existing orders. Makers with open orders still need to ship them. Close only in an emergency." confirmLabel="Close the marketplace" />
        ) : (
          <ConfirmButton action={setLaunch} fields={{ mode: "live" }} disabled={!!forced} variant="primary" size="lg" confirmVariant="primary" label="Open the marketplace" title="Open woolup to everyone?" body="Shops, products and checkout become public right away. Make sure the legal review is finished, Stripe is live and at least one order has been tested from start to finish." confirmLabel="Open the marketplace">
            <TextField name="confirm" label="Type “open woolup” to confirm" autoComplete="off" />
          </ConfirmButton>
        )}
      </Panel>
      <Panel title="Early access for invited makers" description="Lets invited makers activate their account and prepare their shop while the public site stays closed. Turn it on before you send invitations.">
        <p className="mb-5">Now: <Status tone={launch.makerAccess ? "good" : "neutral"}>{launch.makerAccess ? "On" : "Off"}</Status>{live && <span className="ml-3 text-muted">Not needed while the marketplace is open.</span>}</p>
        <ActionButton action={setLaunch} fields={{ makerAccess: !launch.makerAccess }} variant="secondary">{launch.makerAccess ? "Turn off maker access" : "Turn on maker access"}</ActionButton>
      </Panel>
    </>
  );
}
