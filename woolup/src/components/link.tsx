"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useT } from "@/i18n/client";

/** next/link that keeps the visitor in their language. */
export function Link({ href, ...props }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const { path } = useT();
  return <NextLink href={path(href)} {...props} />;
}
