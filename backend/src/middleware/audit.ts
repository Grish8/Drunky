import type { Request } from "express";
import { db } from "../database/client";
import { auditLogs } from "../database/schema";
export async function logAudit(req:Request&{auth?:{id:string}},action:string,targetType?:string,targetId?:string,metadata:Record<string,unknown>={}){await db.insert(auditLogs).values({actorId:req.auth?.id,action,targetType,targetId,metadata,ip:req.ip}).returning();}
