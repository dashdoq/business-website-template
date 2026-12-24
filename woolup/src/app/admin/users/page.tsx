import type { Prisma } from "@/generated/prisma/client";
import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { FilterBar } from "@/components/ui/filter-bar";
import { TextArea } from "@/components/ui/form";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { query } from "@/lib/query";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { setAdministrator, setUserSuspended } from "../actions";

export const metadata = { title: "Users" };
const SIZE = 50;
const ROLES = [{ value: "BUYER", label: "Buyer" }, { value: "SELLER", label: "Maker" }, { value: "ADMIN", label: "Administrator" }] as const;

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  const { q, role, page: raw } = await searchParams;
  const me = await requireAdmin();
  const page = readPage(raw);
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    role: ROLES.find((r) => r.value === role)?.value,
    ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [users, total] = await Promise.all([
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { seller: { select: { id: true, shopName: true } }, _count: { select: { orders: { where: { status: "PAID" } } } } } }),
    db.user.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Users" description="Everyone with an account." />
      <FilterBar search={{ label: "Name or email", value: q }} choices={[{ name: "role", label: "Role", value: role, options: [...ROLES] }]} clearHref="/admin/users" />
      {users.length ? (
        <Table head={["Name", "Role", "Orders", "Joined", ""]}>
          {users.map((u) => (
            <tr key={u.id}>
              <td>
                <span className="font-semibold">{u.name}</span> {u.isDemo && <Status>Demo</Status>} {u.suspendedAt && <Status tone="bad">Suspended</Status>}
                <br />
                <span className="text-muted">{u.email}{u.country && `, ${countryName(u.country)}`}{!u.emailVerifiedAt && " (email not confirmed)"}</span>
                {u.suspendedReason && <p className="mt-1 max-w-md text-sm text-muted">Reason: {u.suspendedReason}</p>}
              </td>
              <td>{ROLES.find((r) => r.value === u.role)?.label}{u.seller && <><br /><Link href={`/admin/makers/${u.seller.id}`} className="link">{u.seller.shopName}</Link></>}</td>
              <td>{u._count.orders}</td>
              <td className="whitespace-nowrap">{formatDate(u.createdAt)}</td>
              <td className="space-y-2 text-right">
                {u.id !== me.id && (
                  <>
                    {u.suspendedAt ? (
                      <ConfirmButton action={setUserSuspended} fields={{ id: u.id, suspend: false }} label="Reinstate" title={`Reinstate ${u.name}?`} confirmLabel="Reinstate" confirmVariant="primary" />
                    ) : (
                      <ConfirmButton action={setUserSuspended} fields={{ id: u.id, suspend: true }} label="Suspend" title={`Suspend ${u.name}?`} body="They are logged out everywhere and can't log in again. If they have a shop, it disappears from the marketplace." confirmLabel="Suspend">
                        <TextArea name="reason" label="Reason" />
                      </ConfirmButton>
                    )}{" "}
                    <ConfirmButton action={setAdministrator} fields={{ id: u.id, grant: u.role !== "ADMIN" }} variant="quiet" label={u.role === "ADMIN" ? "Remove administrator" : "Make administrator"} title={u.role === "ADMIN" ? `Remove ${u.name} as administrator?` : `Make ${u.name} an administrator?`} body={u.role === "ADMIN" ? "They lose access to this area immediately." : "They will be able to see personal data, refund orders and change every setting."} confirmLabel="Change role" />
                  </>
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="Nobody found">Try a different name, or clear the filters.</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/admin/users${query({ q, role, page: p })}`} />
    </>
  );
}
