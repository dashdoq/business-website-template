"use server";

import { z } from "zod";
import { env } from "@/lib/env";
import { UserError, msg } from "@/lib/errors";
import { emailField, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { sendEmail } from "@/server/email";
import { limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { assertHuman } from "@/server/spam";

const schema = z.object({
  name: requiredText(msg("Enter your name."), 100),
  email: emailField,
  message: requiredText(msg("Write a message."), 4000),
});

export async function sendContactMessage(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const input = parseForm(schema, form);
    await assertHuman(form);
    await limitByClient("contact", { limit: 5, seconds: 3600 });
    const sent = await sendEmail(env().SUPPORT_EMAIL, {
      locale: "en",
      subject: `Contact form: ${input.name}`,
      heading: `Message from ${input.name}`,
      paragraphs: [`Reply to: ${input.email}`, input.message],
    });
    if (!sent) throw new UserError("We couldn't send your message. Try again in a few minutes.");
    return { message: "Your message is on its way. We'll reply by email." };
  });
}
