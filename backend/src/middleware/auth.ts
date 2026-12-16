import type { RequestHandler } from "express";
import { ROLES } from "@drunky/shared";
import { db } from "../database/client";
import { users } from "../database/schema";
import { eq } from "drizzle-orm";
import { readAuthCookies } from "../utils/cookies";
import { verifyAccessToken as verify } from "../utils/jwt";
import { ApiError } from "./error";
export interface AuthRequest extends Express.Request{auth?:{id:string;role:any;scope:"user"|"admin"};user?:typeof users.$inferSelect}
function getToken(req:any,admin=false){return readAuthCookies(req,admin).accessToken||((req.headers.authorization||"").startsWith("Bearer ")?(req.headers.authorization as string).slice(7):undefined)}
export const requireAuth:RequestHandler=async(req:any,_res,next)=>{try{const token=getToken(req,false);if(!token)throw new ApiError(401,"UNAUTHORIZED","Authentication required");const claims=verify(token);if(claims.scope!=="user")throw new ApiError(401,"UNAUTHORIZED","Invalid scope");const rows=await db.select().from(users).where(eq(users.id,claims.sub)).limit(1);const user=rows[0];if(!user||user.status!=="active"||user.deletedAt)throw new ApiError(401,"UNAUTHORIZED","Account unavailable");req.auth={id:user.id,role:user.role,scope:"user"};req.user=user;next()}catch(e){next(e instanceof ApiError?e:new ApiError(401,"UNAUTHORIZED","Invalid or expired token"))}};
export const requireAdmin:RequestHandler=async(req:any,_res,next)=>{try{const token=getToken(req,true)||getToken(req,false);if(!token)throw new ApiError(401,"UNAUTHORIZED","Admin authentication required");const claims=verify(token);if(claims.scope!=="admin")throw new ApiError(403,"FORBIDDEN","Admin scope required");const rows=await db.select().from(users).where(eq(users.id,claims.sub)).limit(1);const user=rows[0];if(!user||user.status!=="active"||user.deletedAt||!["moderator","admin","super_admin"].includes(user.role))throw new ApiError(403,"FORBIDDEN","Admin unavailable");req.auth={id:user.id,role:user.role,scope:"admin"};req.user=user;next()}catch(e){next(e instanceof ApiError?e:new ApiError(401,"UNAUTHORIZED","Invalid admin token"))}};
export const requireRole=(...roles:string[]):RequestHandler=>(req:any,_res,next)=>{if(!req.auth||!roles.includes(req.auth.role))throw new ApiError(403,"FORBIDDEN","Insufficient role");next()};
export function wildcardPermissions(role:keyof typeof ROLES,permission:string){const perms=ROLES[role as keyof typeof ROLES] as readonly string[];return perms.includes("*")||perms.includes(permission)||perms.some(p=>p.endsWith(":*")&&permission.startsWith(p.slice(0,-1)));}
export const requirePermission=(permission:string):RequestHandler=>(req:any,_res,next)=>{if(!req.auth||!wildcardPermissions(req.auth.role,permission))throw new ApiError(403,"FORBIDDEN","Permission denied");next()};
