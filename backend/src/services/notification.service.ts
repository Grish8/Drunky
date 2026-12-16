import { and,eq,desc } from "drizzle-orm";
import { db } from "../database/client";
import { notifications } from "../database/schema";
export async function createNotification(userId:string,type:any,title:string,body:string,data:Record<string,unknown>={}){const [row]=await db.insert(notifications).values({userId,type,title,body,data}).returning();return row;}
export async function listNotifications(userId:string){return db.select().from(notifications).where(eq(notifications.userId,userId)).orderBy(desc(notifications.createdAt)).limit(100);}
export async function markRead(userId:string,id:string){await db.update(notifications).set({readAt:new Date()}).where(and(eq(notifications.id,id),eq(notifications.userId,userId)));}
export async function markAllRead(userId:string){await db.update(notifications).set({readAt:new Date()}).where(eq(notifications.userId,userId));}
