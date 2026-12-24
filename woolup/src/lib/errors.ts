export type Vars = Record<string, string | number>;

/**
 * An error whose message is safe and useful to show to the person using the site.
 * Messages are English source strings and are translated at the edge (see run-action.ts).
 */
export class UserError extends Error {
  constructor(
    message: string,
    readonly vars?: Vars,
    readonly field?: string,
  ) {
    super(message);
    this.name = "UserError";
  }
}

/** Marks a string for translation extraction without translating it here. */
export const msg = (source: string) => source;
