import { env } from "./env";

/** Missing details are shown as visible gaps so they can't be overlooked before launch. */
export function company() {
  const e = env();
  const gap = (what: string) => `[${what} to be added]`;
  return {
    name: e.COMPANY_NAME ?? gap("Company name"),
    address: e.COMPANY_ADDRESS ?? gap("Registered address"),
    registration: e.COMPANY_REGISTRATION ?? gap("Company registration number"),
    vatId: e.COMPANY_VAT_ID ?? gap("VAT number"),
    email: e.SUPPORT_EMAIL,
  };
}
