"use client";

import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import type { FormAction } from "@/lib/form-state";
import { Button } from "./button";
import { ActionForm, SubmitButton } from "./form";

type Fields = Record<string, string | number | boolean>;

const Hidden = ({ fields }: { fields: Fields }) =>
  Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={String(value)} />);

/** One button that runs one server action. */
export function ActionButton({ action, fields = {}, children, className, ...props }: { action: FormAction; fields?: Fields; children: ReactNode } & Omit<ComponentProps<typeof Button>, "action">) {
  return (
    <ActionForm action={action} className={cn("inline-flex flex-col items-start gap-2 space-y-0", className)}>
      <Hidden fields={fields} />
      <SubmitButton {...props}>{children}</SubmitButton>
    </ActionForm>
  );
}

/** Asks first. Use it for anything that is hard to undo; pass extra fields as children. */
export function ConfirmButton({ action, fields = {}, label, title, body, confirmLabel, children, variant = "secondary", confirmVariant = "danger", size = "sm", className, disabled }: {
  action: FormAction;
  fields?: Fields;
  label: ReactNode;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  children?: ReactNode;
  confirmVariant?: ComponentProps<typeof Button>["variant"];
} & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className" | "disabled">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const show = () => {
    setOpen(true);
    dialog.current?.showModal();
  };
  return (
    <>
      <Button variant={variant} size={size} className={className} disabled={disabled} onClick={show}>
        {label}
      </Button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-label={title}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-md bg-ivory p-7 text-left text-base font-normal text-charcoal shadow-2xl backdrop:bg-charcoal/50"
      >
        <h2 className="text-heading">{title}</h2>
        {body && <div className="mt-3 text-muted">{body}</div>}
        {open && (
          <ActionForm action={action} className="mt-5 space-y-5" onSuccess={() => dialog.current?.close()}>
            <Hidden fields={fields} />
            {children}
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => dialog.current?.close()}>
                {t("Cancel")}
              </Button>
              <SubmitButton variant={confirmVariant}>{confirmLabel}</SubmitButton>
            </div>
          </ActionForm>
        )}
      </dialog>
    </>
  );
}
