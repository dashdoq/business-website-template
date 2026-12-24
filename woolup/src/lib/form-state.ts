export type FormState = {
  status: "idle" | "success" | "error";
  /** Changes on every submission so identical results still trigger effects. */
  at?: number;
  message?: string;
  errors?: Record<string, string>;
  redirectTo?: string;
  data?: Record<string, string>;
};

export const idle: FormState = { status: "idle" };

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;
