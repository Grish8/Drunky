import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MatchDTO } from "@drunky/shared";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { api } from "../../lib/api";

interface ConversationSummary { id: string; matchId: string }

export default function MatchesPage() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState("");
  const matchesQuery = useQuery({ queryKey: ["matches"], queryFn: () => api.matches.list() as Promise<MatchDTO[]> });
  const conversationsQuery = useQuery({ queryKey: ["conversations"], queryFn: () => api.chat.conversations() as Promise<ConversationSummary[]> });
  const unmatchMutation = useMutation({
    mutationFn: (id: string) => api.matches.unmatch(id),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["matches"] }); },
    onError: (error: Error) => setActionError(error.message),
  });
  const matches = matchesQuery.data || [];
  const conversations = conversationsQuery.data || [];

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-5 text-3xl font-bold">Matches</h1>
      {matchesQuery.isPending && <Card role="status">Loading your matches…</Card>}
      {matchesQuery.isError && <Card role="alert" className="border-danger">
        <p>Couldn’t load matches. {matchesQuery.error.message}</p>
        <Button className="mt-3" variant="secondary" onClick={() => void matchesQuery.refetch()}>Try again</Button>
      </Card>}
      {conversationsQuery.isError && <Card role="alert" className="mb-3 border-danger">
        <p>Chat links aren’t available right now. {conversationsQuery.error.message}</p>
        <Button className="mt-2" variant="secondary" onClick={() => void conversationsQuery.refetch()}>Retry chats</Button>
      </Card>}
      {actionError && <Card role="alert" className="mb-3 border-danger">
        <p>Couldn’t update the match. {actionError}</p>
        <Button className="mt-2" variant="secondary" onClick={() => setActionError("")}>Dismiss</Button>
      </Card>}
      {matchesQuery.isSuccess && matches.length === 0 && <Card className="py-12 text-center">
        <h2 className="text-xl">No matches yet</h2>
        <p className="mt-2 text-muted">Browse discovery to meet people nearby.</p>
        <Link to="/app/discover"><Button className="mt-4">Discover people</Button></Link>
      </Card>}
      <div className="grid gap-3">
        {matches.map((match) => {
          const conversation = conversations.find((item) => item.matchId === match.id);
          return (
            <Card key={match.id} className="flex items-center gap-4">
              {match.user.primaryPhotoUrl
                ? <img src={match.user.primaryPhotoUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
                : <div aria-hidden className="h-14 w-14 rounded-full bg-primary" />}
              <div className="min-w-0 flex-1">
                <b>{match.user.displayName}</b>
                <p className="truncate text-sm text-muted">{match.lastMessage || "Say hello"}</p>
              </div>
              {conversation && <Link to={`/app/chat/${conversation.id}`}><Button>Chat</Button></Link>}
              <Button
                variant="danger"
                disabled={unmatchMutation.isPending}
                onClick={() => {
                  if (window.confirm(`Unmatch ${match.user.displayName}?`)) {
                    setActionError("");
                    unmatchMutation.mutate(match.id);
                  }
                }}
              >
                Unmatch
              </Button>
            </Card>
          );
        })}
      </div>
    </main>
  );
}
