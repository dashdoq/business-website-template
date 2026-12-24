import { redirect, unstable_rethrow } from "next/navigation";
import { ZodError, type z } from "zod";
import { getT } from "@/i18n/server";
import { UserError } from "@/lib/errors";
import type { FormState } from "@/lib/form-state";

export type Success = { message?: string; redirectTo?: string; data?: Record<string, string> };

/** Turns the outcome of a server action into something a form can show. */
export async function runAction(work: () => Promise<Success | void>): Promise<FormState> {
  const { t, path } = await getT();
  try {
    const result = (await work()) ?? {};
    // Redirecting here rather than in the browser: the action may have refreshed the page,
    // and with it removed the very form that would have to react.
    if (result.redirectTo) redirect(result.redirectTo.startsWith("/") ? path(result.redirectTo) : result.redirectTo);
    return {
      status: "success",
      at: Date.now(),
      message: result.message && t(result.message),
      data: result.data,
    };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ZodError) {
      const errors: Record<string, string> = {};
      for (const issue of error.issues) errors[issue.path.join(".")] ??= t(issue.message);
      return { status: "error", at: Date.now(), message: t("Check the highlighted fields and try again."), errors };
    }
    if (error instanceof UserError) {
      const message = t(error.message, error.vars);
      return error.field
        ? { status: "error", at: Date.now(), message, errors: { [error.field]: message } }
        : { status: "error", at: Date.now(), message };
    }
    console.error("[action]", error);
    return { status: "error", at: Date.now(), message: t("Something went wrong on our side and nothing was saved. Try again in a moment.") };
  }
}

/** Repeated fields named "x[]" become arrays; everything else is a trimmed string. */
export function formObject(form: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$")) continue;
    if (key.endsWith("[]")) result[key.slice(0, -2)] = form.getAll(key).map(String);
    else {
      const value = form.get(key);
      result[key] = typeof value === "string" ? value.trim() : value;
    }
  }
  return result;
}

export const parseForm = <S extends z.ZodType>(schema: S, form: FormData): z.output<S> => schema.parse(formObject(form));
