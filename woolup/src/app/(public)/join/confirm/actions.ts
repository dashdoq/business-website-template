"use server";

import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/errors";
import type { FormState } from "@/lib/form-state";
import { confirm } from "@/server/preregistration";
import { runAction } from "@/server/run-action";

export async function confirmRegistration(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    if (!(await confirm(String(form.get("token") ?? "")))) {
      throw new UserError("This link has expired. Register again with the same address and we'll send you a fresh one.");
    }
    revalidatePath("/join/confirm");
  });
}
