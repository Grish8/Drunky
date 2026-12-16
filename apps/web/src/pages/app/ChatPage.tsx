import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import type { MessageDTO } from "@drunky/shared";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { api } from "../../lib/api";

interface ConversationSummary { id: string; matchId: string; lastMessage: string | null; lastMessageAt?: string; unreadCount: number }
interface LiveMessage extends MessageDTO {}

export default function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [text, setText] = useState("");
  const [liveMessages, setLiveMessages] = useState<LiveMessage[]>([]);
  const [socketError, setSocketError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const conversationsQuery = useQuery({ queryKey: ["conversations"], queryFn: () => api.chat.conversations() as Promise<ConversationSummary[]> });
  const messagesQuery = useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () => api.chat.messages(conversationId!) as Promise<MessageDTO[]>,
    enabled: Boolean(conversationId),
  });

  useEffect(() => {
    setLiveMessages([]);
    setSocketError("");
    if (!conversationId) return;
    const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";
    const socket: Socket = io(socketUrl, { withCredentials: true });
    socketRef.current = socket;
    socket.on("connect", () => {
      setSocketError("");
      socket.emit("join_conversation", { conversationId });
      socket.emit("mark_read", { conversationId });
    });
    socket.on("connect_error", (error: Error) => setSocketError(`Chat connection failed: ${error.message}`));
    socket.on("new_message", (message: LiveMessage) => {
      if (message.conversationId === conversationId) setLiveMessages((current) => [...current, message]);
    });
    return () => { socket.disconnect(); socketRef.current = null; };
  }, [conversationId]);

  const conversations = conversationsQuery.data || [];
  const messages = [...(messagesQuery.data || []), ...liveMessages];
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || !conversationId) return;
    const socket = socketRef.current;
    if (!socket?.connected) {
      setSocketError("Chat is reconnecting. Please try sending again.");
      return;
    }
    socket.emit("send_message", { conversationId, text: message });
    setText("");
  };

  return (
    <main className="flex h-[calc(100vh-1rem)] min-h-[32rem]">
      <aside className={`${conversationId ? "hidden md:block" : "block"} w-full border-r border-border p-3 md:w-72`}>
        <h1 className="mb-3 px-3 text-xl font-bold">Chats</h1>
        {conversationsQuery.isPending && <Card role="status">Loading conversations…</Card>}
        {conversationsQuery.isError && <Card role="alert" className="border-danger">
          <p>Couldn’t load conversations. {conversationsQuery.error.message}</p>
          <Button className="mt-2" variant="secondary" onClick={() => void conversationsQuery.refetch()}>Try again</Button>
        </Card>}
        {conversationsQuery.isSuccess && conversations.length === 0 && <Card className="text-sm text-muted">No conversations yet. Match with someone to start a chat.</Card>}
        {conversations.map((conversation) => (
          <Link key={conversation.id} to={`/app/chat/${conversation.id}`} className={`mb-1 block rounded-button p-3 ${conversationId === conversation.id ? "bg-card" : "hover:bg-card"}`}>
            <b>Conversation</b>
            <p className="truncate text-sm text-muted">{conversation.lastMessage || "Start chatting"}</p>
            {conversation.unreadCount > 0 && <span className="text-xs text-secondary">{conversation.unreadCount} unread</span>}
          </Link>
        ))}
      </aside>
      {conversationId ? (
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-border p-4"><Link to="/app/chat" className="md:hidden">← Conversations</Link></header>
          {socketError && <Card role="alert" className="m-3 border-danger">{socketError}</Card>}
          {messagesQuery.isError && <Card role="alert" className="m-3 border-danger">
            <p>Couldn’t load messages. {messagesQuery.error.message}</p>
            <Button className="mt-2" variant="secondary" onClick={() => void messagesQuery.refetch()}>Try again</Button>
          </Card>}
          <div className="flex-1 space-y-2 overflow-auto p-4">
            {messagesQuery.isPending && <p role="status" className="text-muted">Loading messages…</p>}
            {messagesQuery.isSuccess && messages.length === 0 && <Card className="text-center text-muted">No messages yet. Send the first one.</Card>}
            {messages.map((message) => <div key={message.id} className="max-w-[75%] rounded-button bg-card p-3">{message.text}</div>)}
            <div ref={bottomRef} />
          </div>
          <form className="flex gap-2 border-t border-border p-3" onSubmit={sendMessage}>
            <input className="min-w-0 flex-1 rounded-button border border-border bg-background px-3" value={text} onChange={(event) => setText(event.target.value)} placeholder="Message" aria-label="Message" />
            <Button type="submit" disabled={!text.trim()}>Send</Button>
          </form>
        </section>
      ) : <section className="hidden flex-1 items-center justify-center text-muted md:flex">Select a conversation</section>}
    </main>
  );
}
