"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserError, msg } from "@/lib/errors";
import { requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { requireUser } from "@/server/auth";
import { reply } from "@/server/messaging";
import { limitBy } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { addDisputeMessage, escalateDispute } from "@/server/trust";

/** Conversations have two sides; both the account and the dashboard use these. */
const messageSchema = z.object({ id: z.string().max(40), body: requiredText(msg("Write a message."), 3000) });

export async function sendReply(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { id, body } = parseForm(messageSchema, form);
    await limitBy("message", user.id, { limit: 60, seconds: 3600 });
    await reply(id, user.id, body);
    revalidatePath("/", "layout");
  });
}

export async function replyToDispute(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { id, body } = parseForm(messageSchema, form);
    await limitBy("message", user.id, { limit: 60, seconds: 3600 });
    await addDisputeMessage(user, id, body);
    revalidatePath("/", "layout");
  });
}

export async function askWoolup(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const id = form.get("id");
    if (typeof id !== "string") throw new UserError("We couldn't find this problem report.");
    await escalateDispute(user, id);
    revalidatePath("/", "layout");
    return { message: "We'll read everything and decide. Both of you get an email." };
  });
}
