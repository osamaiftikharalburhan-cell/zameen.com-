import type { Prisma, Role } from "@prisma/client";

import {
  AdminTable,
  AdminTableHead,
  EmptyRow,
  FilterTabs,
  readPage,
  readParam,
  SearchForm,
  SimplePagination,
  Td,
  Th,
} from "@/components/admin/admin-table";
import { BlockToggle, RoleSelect } from "@/components/admin/user-controls";
import { VerifiedToggle } from "@/components/admin/verified-toggle";
import { Badge } from "@/components/ui/badge";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Users" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 25;
const FILTERS = ["ALL", "BUYER", "AGENT", "ADMIN", "BLOCKED"] as const;
type UserFilter = (typeof FILTERS)[number];
const FILTER_LABELS: Record<UserFilter, string> = {
  ALL: "All",
  BUYER: "Buyers",
  AGENT: "Agents",
  ADMIN: "Admins",
  BLOCKED: "Blocked",
};

const dateFormat = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" });

function href(params: { filter: UserFilter; q?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.filter !== "ALL") search.set("filter", params.filter);
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `/admin/users?${query}` : "/admin/users";
}

function filterWhere(filter: UserFilter): Prisma.UserWhereInput {
  if (filter === "ALL") return {};
  if (filter === "BLOCKED") return { isBlocked: true };
  return { role: filter as Role };
}

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requirePageRole(["ADMIN"], "/admin/users");

  const params = await searchParams;
  const rawFilter = readParam(params.filter)?.toUpperCase();
  const filter: UserFilter = FILTERS.includes(rawFilter as UserFilter) ? (rawFilter as UserFilter) : "ALL";
  const q = readParam(params.q);
  const page = readPage(params.page);

  const where: Prisma.UserWhereInput = {
    ...filterWhere(filter),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/[\s-]/g, "") } },
            { agency: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, counts, users] = await Promise.all([
    prisma.user.count({ where }),
    Promise.all(FILTERS.map((f) => prisma.user.count({ where: filterWhere(f) }))),
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        isBlocked: true,
        createdAt: true,
        agency: { select: { name: true } },
        _count: { select: { properties: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterTabs
          options={FILTERS.map((f, i) => ({
            href: href({ filter: f, q }),
            label: FILTER_LABELS[f],
            active: f === filter,
            count: counts[i],
          }))}
        />
        <SearchForm
          placeholder="Search name, email, phone…"
          defaultValue={q}
          hidden={{ filter: filter !== "ALL" ? filter : undefined }}
        />
      </div>

      <AdminTable minWidth={900}>
        <AdminTableHead>
          <Th>User</Th>
          <Th>Role</Th>
          <Th>Listings</Th>
          <Th>Badge</Th>
          <Th>Joined</Th>
          <Th className="text-right">Access</Th>
        </AdminTableHead>
        <tbody className="divide-y">
          {users.length === 0 ? (
            <EmptyRow colSpan={6}>{q ? "No users match your search." : "No users here."}</EmptyRow>
          ) : (
            users.map((user) => {
              const isSelf = user.id === admin.id;
              return (
                <tr key={user.id} className="transition-colors hover:bg-muted/30">
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{user.name}</p>
                      {isSelf && <Badge variant="secondary">You</Badge>}
                      {user.isBlocked && <Badge variant="destructive">Blocked</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {[user.phone, user.agency?.name].filter(Boolean).join(" · ")}
                    </p>
                  </Td>
                  <Td>
                    <RoleSelect userId={user.id} name={user.name} role={user.role} disabled={isSelf} />
                  </Td>
                  <Td className="text-muted-foreground">{user._count.properties}</Td>
                  <Td>
                    <VerifiedToggle target="user" id={user.id} verified={user.isVerified} label={user.name} />
                  </Td>
                  <Td className="whitespace-nowrap text-muted-foreground">{dateFormat.format(user.createdAt)}</Td>
                  <Td>
                    <div className="flex justify-end">
                      <BlockToggle userId={user.id} name={user.name} blocked={user.isBlocked} disabled={isSelf} />
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </AdminTable>

      <SimplePagination page={page} totalPages={totalPages} hrefFor={(n) => href({ filter, q, page: n })} />
    </div>
  );
}
