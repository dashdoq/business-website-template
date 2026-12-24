import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER, PATH_HEADER, splitLocale } from "@/i18n/config";
import { env } from "@/lib/env";
import { isPathOpen } from "@/server/launch-paths";
import { getSettings } from "@/server/settings";

/** Runs before every page and action: language, launch phase and content security policy. */
export async function proxy(request: NextRequest) {
  const { locale, path } = splitLocale(request.nextUrl.pathname);
  const { launch } = await getSettings();

  if (!isPathOpen(path, launch) && !(await isAdmin(request))) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Not available yet" }, { status: 404 });
    return NextResponse.redirect(new URL("/", env().APP_URL), 307);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  headers.set(PATH_HEADER, path + request.nextUrl.search);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);

  const target = request.nextUrl.clone();
  target.pathname = path;
  const response =
    path === request.nextUrl.pathname
      ? NextResponse.next({ request: { headers } })
      : NextResponse.rewrite(target, { request: { headers } });
  response.headers.set("content-security-policy", csp);
  return response;
}

/** Lets administrators preview the marketplace. Pages still re-check the role in the database. */
async function isAdmin(request: NextRequest): Promise<boolean> {
  const secure = env().APP_URL.startsWith("https");
  const cookieName = secure ? "__Secure-woolup.session" : "woolup.session";
  const token = await getToken({ req: request, secret: env().AUTH_SECRET, cookieName, salt: cookieName });
  return token?.role === "ADMIN";
}

function contentSecurityPolicy(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // React sets inline style attributes, which nonces can't cover.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "frame-src https://challenges.cloudflare.com",
    "form-action 'self' https://checkout.stripe.com https://connect.stripe.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|icon\\.svg|opengraph-image|apple-icon|favicon\\.ico).*)"],
};
