import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AccountStatus, Paginated, Role } from "@drunky/shared";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { api } from "../../lib/api";

interface AdminUser { id: string; fullName: string; email: string; role: Role; status: AccountStatus }
type UserAction = "suspend" | "ban" | "restore";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const usersQuery = useQuery({
    queryKey: ["admin-users", search, page],
    queryFn: () => api.admin.users.list({ search, page, pageSize: 20 }) as Promise<Paginated<AdminUser>>,
  });
  const actionMutation = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: UserAction; reason?: string }) => api.admin.users.action(id, { action, reason }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
    onError: (error: Error) => setActionError(error.message),
  });
  const result = usersQuery.data;
  const items = result?.items ?? [];
  const maxPage = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const performAction = (user: AdminUser, action: UserAction) => {
    const reason = window.prompt(`Reason to ${action} ${user.fullName}?`);
    if (reason === null) return;
    setActionError("");
    actionMutation.mutate({ id: user.id, action, reason: reason.trim() || undefined });
  };

  return (
    <main>
      <h1 className="mb-5 text-3xl font-bold">Users</h1>
      <label className="mb-4 block">
        <span className="sr-only">Search users</span>
        <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name or email" className="w-full max-w-md rounded-button border border-border bg-background p-3" />
      </label>
      {usersQuery.isPending && <Card role="status">Loading users…</Card>}
      {usersQuery.isError && <Card role="alert" className="border-danger">
        <p>Couldn’t load users. {usersQuery.error.message}</p>
        <Button className="mt-3" variant="secondary" onClick={() => void usersQuery.refetch()}>Try again</Button>
      </Card>}
      {actionError && <Card role="alert" className="mb-4 border-danger">
        <p>User action failed. {actionError}</p>
        <Button className="mt-2" variant="secondary" onClick={() => setActionError("")}>Dismiss</Button>
      </Card>}
      {usersQuery.isSuccess && items.length === 0 && <Card className="py-12 text-center">
        <h2 className="text-xl">No users found</h2>
        <p className="mt-2 text-muted">{search ? "Try a different search." : "There are no accounts to display."}</p>
      </Card>}
      {usersQuery.isSuccess && items.length > 0 && result && <>
        <div className="overflow-auto rounded-card border border-border">
          <table className="w-full text-left">
            <thead className="bg-card text-muted"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
            <tbody>{items.map((user) => <tr key={user.id} className="border-t border-border">
              <td className="p-3">{user.fullName}</td>
              <td className="p-3">{user.email}</td>
              <td className="p-3">{user.role}</td>
              <td className="p-3">{user.status}</td>
              <td className="space-x-1 whitespace-nowrap p-3">
                <Button variant="secondary" disabled={actionMutation.isPending || user.status === "suspended"} onClick={() => performAction(user, "suspend")}>Suspend</Button>
                <Button variant="danger" disabled={actionMutation.isPending || user.status === "banned"} onClick={() => performAction(user, "ban")}>Ban</Button>
                <Button disabled={actionMutation.isPending || user.status === "active"} onClick={() => performAction(user, "restore")}>Restore</Button>
              </td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
          <span className="text-sm text-muted">Page {page} of {maxPage} · {result.total} users</span>
          <Button disabled={page >= maxPage} onClick={() => setPage((current) => Math.min(maxPage, current + 1))}>Next</Button>
        </div>
      </>}
    </main>
  );
}
