import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { and,eq,or,sql } from "drizzle-orm";
import { verifyAccessToken } from "../utils/jwt";
import { readAuthCookies } from "../utils/cookies";
import { db } from "../database/client";
import { matches,conversations,messages,users } from "../database/schema";
import { createNotification } from "../services/notification.service";
export function createSocketServer(httpServer:HttpServer){const io=new Server(httpServer,{cors:{origin:(process.env.CLIENT_ORIGIN||"http://localhost:5173").split(","),credentials:true}});
 const online=new Map<string,string>();
 io.use((socket,next)=>{try{const token=(socket.handshake.auth?.token as string|undefined)||(socket.handshake.headers.cookie?.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1]);if(!token)throw new Error("Unauthorized");const claims=verifyAccessToken(decodeURIComponent(token));if(claims.scope!=="user")throw new Error("Unauthorized");(socket.data as any).userId=claims.sub;next()}catch{next(new Error("Unauthorized"))}});
 io.on("connection",socket=>{const userId=socket.data.userId as string;online.set(userId,socket.id);io.emit("presence",{userId,online:true});socket.on("disconnect",()=>{online.delete(userId);io.emit("presence",{userId,online:false})});socket.on("join_conversation",async({conversationId})=>{const [row]=await db.select({match:matches}).from(conversations).innerJoin(matches,eq(conversations.matchId,matches.id)).where(eq(conversations.id,conversationId)).limit(1);if(row&&[row.match.userAId,row.match.userBId].includes(userId))socket.join(`conversation:${conversationId}`)});
 socket.on("send_message",async({conversationId,text})=>{if(!text?.trim())return;const [row]=await db.select({match:matches}).from(conversations).innerJoin(matches,eq(conversations.matchId,matches.id)).where(eq(conversations.id,conversationId)).limit(1);if(!row||![row.match.userAId,row.match.userBId].includes(userId))return;const [message]=await db.insert(messages).values({conversationId,senderId:userId,text:text.trim()}).returning();await db.update(conversations).set({lastMessageAt:new Date()}).where(eq(conversations.id,conversationId));const recipient=row.match.userAId===userId?row.match.userBId:row.match.userAId;const payload={id:message.id,conversationId,senderId:userId,text:message.text,createdAt:message.createdAt.toISOString()};io.to(`conversation:${conversationId}`).emit("new_message",payload);if(!io.sockets.adapter.rooms.get(`conversation:${conversationId}`)?.has(online.get(recipient)||""))await createNotification(recipient,"message","New message","You have a new chat message",{conversationId});await db.update(users).set({lastActiveAt:new Date()}).where(eq(users.id,userId));});
 socket.on("mark_read",async({conversationId})=>{await db.update(messages).set({readAt:new Date()}).where(and(eq(messages.conversationId,conversationId),sql`${messages.readAt} is null`));});
 socket.on("typing_start",({conversationId})=>socket.to(`conversation:${conversationId}`).emit("typing_start",{conversationId,userId}));
 socket.on("typing_stop",({conversationId})=>socket.to(`conversation:${conversationId}`).emit("typing_stop",{conversationId,userId}));
 });
 return io;
}
