"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useId,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { idle, type FormAction, type FormState } from "@/lib/form-state";
import { Button } from "./button";

const FormContext = createContext<{ state: FormState; pending: boolean }>({ state: idle, pending: false });
export const useFormState = () => use(FormContext);

type ActionFormProps = Omit<ComponentProps<"form">, "action" | "children"> & {
  action: FormAction;
  children: ReactNode;
  resetOnSuccess?: boolean;
  /** Set when the form renders its own success screen. */
  hideMessage?: boolean;
  onSuccess?: (state: FormState) => void;
};

/**
 * A form bound to a server action. It works without JavaScript; with JavaScript it keeps
 * what people typed when something needs correcting, and moves focus to the first problem.
 */
export function ActionForm({ action, children, resetOnSuccess, hideMessage, onSuccess, className, ...props }: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, idle);
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const succeeded = useRef(onSuccess);
  useEffect(() => {
    succeeded.current = onSuccess;
  });

  useEffect(() => {
    if (state.status === "success") {
      if (resetOnSuccess) form.current?.reset();
      succeeded.current?.(state);
      if (state.redirectTo?.startsWith("http")) window.location.assign(state.redirectTo);
      else if (state.redirectTo) router.push(state.redirectTo);
    }
    if (state.status === "error" && state.errors) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state, resetOnSuccess, router]);

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={form}
        action={dispatch}
        onSubmit={(event) => {
          // Dispatching by hand avoids React clearing the fields after every submission.
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          startTransition(() => dispatch(data));
        }}
        noValidate
        className={cn("space-y-6", className)}
        {...props}
      >
        {children}
        {!hideMessage && <FormMessage />}
      </form>
    </FormContext>
  );
}

export function FormMessage({ className }: { className?: string }) {
  const { state } = useFormState();
  return (
    <div aria-live="polite" className={cn(!state.message && "sr-only", className)}>
      {state.message && (
        <p
          className={cn(
            "border-l-4 py-1.5 pl-3 text-[0.975rem]",
            state.status === "error" ? "border-danger text-danger" : "border-moss text-moss",
          )}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({ children, pendingLabel, ...props }: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormState();
  const { t } = useT();
  return (
    <Button type="submit" aria-disabled={pending} {...props} disabled={pending || props.disabled}>
      {pending ? (pendingLabel ?? t("One moment…")) : children}
    </Button>
  );
}

type FieldShell = { label: string; hint?: ReactNode; optional?: boolean; className?: string };

function useField(name: string) {
  const id = useId();
  const { state } = useFormState();
  const error = state.errors?.[name.replace(/\[\]$/, "")];
  return { id, error, describedBy: `${id}-hint ${id}-error` };
}

function Shell({ id, label, hint, optional, error, className, children }: FieldShell & { id: string; error?: string; children: ReactNode }) {
  const { t } = useT();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> {t("(optional)")}</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.9375rem] leading-snug text-muted">
          {hint}
        </p>
      )}
      <FieldError id={id} error={error} />
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return (
    <p id={`${id}-error`} className={cn("mt-1.5 text-[0.9375rem] font-medium text-danger", !error && "hidden")}>
      {error}
    </p>
  );
}

export function TextField({ label, hint, optional, className, name, prefix, ...props }: FieldShell & Omit<ComponentProps<"input">, "name" | "prefix"> & { name: string; prefix?: string }) {
  const { id, error, describedBy } = useField(name);
  return (
    <Shell {...{ id, label, hint, optional, error, className }}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">{prefix}</span>}
        <input
          id={id}
          name={name}
          type="text"
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cn("field", prefix && "pl-8")}
          {...props}
        />
      </div>
    </Shell>
  );
}

export function TextArea({ label, hint, optional, className, name, ...props }: FieldShell & Omit<ComponentProps<"textarea">, "name"> & { name: string }) {
  const { id, error, describedBy } = useField(name);
  return (
    <Shell {...{ id, label, hint, optional, error, className }}>
      <textarea id={id} name={name} rows={4} aria-invalid={!!error} aria-describedby={describedBy} className="field" {...props} />
    </Shell>
  );
}

export function SelectField({ label, hint, optional, className, name, options, placeholder, ...props }: FieldShell & Omit<ComponentProps<"select">, "name"> & { name: string; placeholder?: string; options: { value: string; label: string }[] }) {
  const { id, error, describedBy } = useField(name);
  return (
    <Shell {...{ id, label, hint, optional, error, className }}>
      <select id={id} name={name} aria-invalid={!!error} aria-describedby={describedBy} className="field" {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function CheckboxField({ label, hint, className, name, ...props }: { label: ReactNode; hint?: ReactNode; className?: string; name: string } & Omit<ComponentProps<"input">, "name">) {
  const { id, error, describedBy } = useField(name);
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          name={name}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className="mt-1 size-5 shrink-0 accent-terracotta"
          {...props}
        />
        <span>{label}</span>
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 pl-8 text-[0.9375rem] leading-snug text-muted">
          {hint}
        </p>
      )}
      <div className="pl-8">
        <FieldError id={id} error={error} />
      </div>
    </div>
  );
}

/** Several checkboxes under one question, shown as tappable tags. */
export function ChoiceGroup({ legend, hint, name, options, defaultValue = [], type = "checkbox", className }: { legend: string; hint?: string; name: string; options: { value: string; label: string; hex?: string }[]; defaultValue?: string[]; type?: "checkbox" | "radio"; className?: string }) {
  const { id, error, describedBy } = useField(name);
  return (
    <fieldset className={className} aria-describedby={describedBy}>
      <legend className="mb-2 font-semibold">{legend}</legend>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1 mb-2.5 text-[0.9375rem] text-muted">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((o, index) => (
          <label
            key={o.value}
            className="flex min-h-11 items-center gap-2 rounded-sm border border-[#a4937a] bg-white px-3.5 py-1.5 transition-colors select-none hover:border-charcoal has-checked:border-moss has-checked:bg-moss has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-moss"
          >
            <input
              type={type}
              name={name}
              value={o.value}
              defaultChecked={defaultValue.includes(o.value)}
              aria-invalid={index === 0 ? !!error : undefined}
              className="sr-only"
            />
            {o.hex && <span className="size-4 rounded-full border border-charcoal/25" style={{ background: o.hex }} />}
            {o.label}
          </label>
        ))}
      </div>
      <FieldError id={id} error={error} />
    </fieldset>
  );
}
