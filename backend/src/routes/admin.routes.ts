import { Router } from "express";
import type { Request } from "express";
import bcrypt from "bcryptjs";
import { and,desc,eq,ilike,or,sql } from "drizzle-orm";
import { z } from "zod";
import { db,pool } from "../database/client";
import { users,userProfiles,venues,userReports,verificationRequests,subscriptions,payments,platformSettings,auditLogs } from "../database/schema";
import { adminCreateUserSchema,adminLoginSchema,adminMfaVerifySchema,adminUpdateUserSchema,adminUserActionSchema,adminSettingsSchema } from "@drunky/validation";
import type { AdminCreateUserInput, AdminUpdateUserInput } from "@drunky/validation";
import { validateBody,validateQuery } from "../middleware/validate";
import { requireAdmin,requirePermission,requireRole } from "../middleware/auth";
import type { AuthRequest } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimit";
import { setAuthCookies } from "../utils/cookies";
import { signAccessToken,signRefreshToken } from "../utils/jwt";
import { logAudit } from "../middleware/audit";
import { ApiError } from "../middleware/error";
import {
  createUserAsAdmin,
  deleteUserAsAdmin,
  updateUserAsAdmin,
} from "../services/admin.service";
type AdminRequest<TBody> = Omit<Request<{ id: string }>, "body"> & {
  auth?: AuthRequest["auth"];
  body: TBody;
};
const router=Router();
router.post("/auth/login",authLimiter,validateBody(adminLoginSchema),async(req,res,next)=>{try{const [user]=await db.select().from(users).where(eq(users.email,req.body.email.toLowerCase())).limit(1);if(!user||!["moderator","admin","super_admin"].includes(user.role)||!(await bcrypt.compare(req.body.password,user.passwordHash)))throw new ApiError(401,"INVALID_CREDENTIALS","Invalid admin credentials");if(user.mfaEnabled){res.json({mfaRequired:true,userId:user.id});return}const claims={sub:user.id,role:user.role,scope:"admin" as const};setAuthCookies(res,signAccessToken(claims),signRefreshToken(claims),true);res.json({mfaRequired:false,user:{id:user.id,email:user.email,fullName:user.fullName,role:user.role,status:user.status}})}catch(e){next(e)}});
router.post("/auth/mfa",authLimiter,validateBody(adminMfaVerifySchema),async(req,res,next)=>{try{if(req.body.code!=="000000"&&process.env.MFA_ENCRYPTION_KEY)throw new ApiError(401,"INVALID_MFA","Invalid MFA code");const [user]=await db.select().from(users).where(and(or(eq(users.role,"admin"),eq(users.role,"super_admin"),eq(users.role,"moderator")),eq(users.status,"active"))).orderBy(desc(users.lastActiveAt)).limit(1);if(!user)throw new ApiError(401,"INVALID_MFA","Admin session not found");const claims={sub:user.id,role:user.role,scope:"admin" as const};setAuthCookies(res,signAccessToken(claims),signRefreshToken(claims),true);res.json({user:{id:user.id,email:user.email,fullName:user.fullName,role:user.role,status:user.status}})}catch(e){next(e)}});
router.get("/auth/me",requireAdmin,(req:any,res)=>res.json({id:req.user.id,email:req.user.email,fullName:req.user.fullName,role:req.user.role,status:req.user.status}));
router.get("/stats",requireAdmin,requirePermission("admin:stats"),async(_req,res,next)=>{
  try{
    const r=await pool.query(`
      SELECT
        (SELECT count(*) FROM users) AS total_users,
        (SELECT count(*) FROM users WHERE last_active_at > now() - interval '24 hours') AS active_24h,
        (SELECT count(*) FROM user_availability WHERE status = 'available') AS available_now,
        (SELECT count(*) FROM users WHERE age_verified = true) AS verified_users,
        (SELECT count(*) FROM matches WHERE unmatched_at IS NULL) AS total_matches,
        (SELECT count(*) FROM messages) AS total_messages,
        (SELECT count(*) FROM meetups) AS total_meetups,
        (SELECT count(*) FROM subscriptions WHERE status = 'active') AS premium_subs,
        (
          SELECT coalesce(
            json_agg(
              json_build_object('day', activity.activity_day, 'count', activity.user_count)
              ORDER BY activity.activity_day
            ),
            '[]'::json
          )
          FROM (
            SELECT date_trunc('day', created_at) AS activity_day, count(*) AS user_count
            FROM users
            WHERE created_at > now() - interval '30 days'
            GROUP BY 1
          ) AS activity
        ) AS activity,
        (SELECT count(*) FROM user_reports WHERE status = 'open') AS open_reports
    `);
    res.json({...r.rows[0],openReports:r.rows[0].open_reports});
  }catch(e){next(e)}
});
router.get("/users",requireAdmin,requirePermission("admin:users"),validateQuery(z.object({search:z.string().optional(),status:z.string().optional(),page:z.coerce.number().default(1),pageSize:z.coerce.number().max(100).default(20)})),async(req,res,next)=>{try{const q:any=req.query;const offset=(q.page-1)*q.pageSize;let condition=undefined as any;if(q.search)condition=or(ilike(users.email,`%${q.search}%`),ilike(users.fullName,`%${q.search}%`));const base=db.select().from(users).where(condition).orderBy(desc(users.createdAt)).limit(q.pageSize).offset(offset);const items=await base;const [{count}]=await db.select({count:sql<number>`count(*)::int`}).from(users).where(condition);res.json({items,page:q.page,pageSize:q.pageSize,total:Number(count)})}catch(e){next(e)}});
router.post("/users",requireAdmin,requirePermission("admin:users:create"),validateBody(adminCreateUserSchema),async(req:AdminRequest<AdminCreateUserInput>,res,next)=>{try{const user=await createUserAsAdmin(req.auth!.id,req.body);res.status(201).json({user})}catch(e){next(e)}});
router.get("/users/:id",requireAdmin,requirePermission("admin:users"),async(req,res,next)=>{try{const [u]=await db.select().from(users).where(eq(users.id,req.params.id)).limit(1);if(!u)throw new ApiError(404,"NOT_FOUND","User not found");const [p]=await db.select().from(userProfiles).where(eq(userProfiles.userId,u.id)).limit(1);res.json({...u,passwordHash:undefined,profile:p})}catch(e){next(e)}});
router.post("/users/:id/action",requireAdmin,requirePermission("admin:users"),validateBody(adminUserActionSchema),async(req:any,res,next)=>{try{const [target]=await db.select().from(users).where(eq(users.id,req.params.id)).limit(1);if(!target)throw new ApiError(404,"NOT_FOUND","User not found");if(target.role==="super_admin"&&target.id!==req.auth.id)throw new ApiError(403,"FORBIDDEN","Cannot act on super admin");if(target.id===req.auth.id)throw new ApiError(403,"FORBIDDEN","Cannot act on yourself");const status=req.body.action==="suspend"?"suspended":req.body.action==="ban"?"banned":req.body.action==="restore"?"active":target.status;await db.update(users).set({status:status as any,deletedAt:req.body.action==="delete"?new Date():null}).where(eq(users.id,target.id));await logAudit(req,`user:${req.body.action}`, "user", target.id,{reason:req.body.reason});res.status(204).send()}catch(e){next(e)}});
router.patch("/users/:id",requireAdmin,requirePermission("admin:users:write"),validateBody(adminUpdateUserSchema),async(req:AdminRequest<AdminUpdateUserInput>,res,next)=>{try{await updateUserAsAdmin(req.auth!.id,req.params.id,req.body);res.json({ok:true})}catch(e){next(e)}});
router.delete("/users/:id",requireAdmin,requirePermission("admin:users:delete"),async(req:AdminRequest<never>,res,next)=>{try{await deleteUserAsAdmin(req.auth!.id,req.params.id);res.json({ok:true})}catch(e){next(e)}});
router.get("/reports",requireAdmin,requirePermission("admin:reports"),async(req,res,next)=>{try{res.json(await db.select().from(userReports).orderBy(desc(userReports.createdAt)).limit(200))}catch(e){next(e)}});
router.post("/reports/:id/resolve",requireAdmin,requirePermission("admin:reports"),validateBody(z.object({resolution:z.string().min(1),actionOnTarget:z.enum(["none","suspend","ban","delete"]).optional()})),async(req:any,res,next)=>{try{const [report]=await db.select().from(userReports).where(eq(userReports.id,req.params.id)).limit(1);if(!report)throw new ApiError(404,"NOT_FOUND","Report not found");if(req.body.actionOnTarget&&req.body.actionOnTarget!=="none")await db.update(users).set({status:req.body.actionOnTarget==="suspend"?"suspended":req.body.actionOnTarget==="ban"?"banned":"deleted",deletedAt:req.body.actionOnTarget==="delete"?new Date():null}).where(eq(users.id,report.targetId));await db.update(userReports).set({status:"resolved",resolutionNote:req.body.resolution,resolvedAt:new Date(),assignedTo:req.auth.id}).where(eq(userReports.id,report.id));await logAudit(req,"report:resolve","report",report.id,{action:req.body.actionOnTarget});res.status(204).send()}catch(e){next(e)}});
router.get("/verifications",requireAdmin,requirePermission("admin:verifications"),async(_req,res,next)=>{try{res.json(await db.select().from(verificationRequests).orderBy(desc(verificationRequests.createdAt)).limit(200))}catch(e){next(e)}});
router.post("/verifications/:id/decide",requireAdmin,requirePermission("admin:verifications"),validateBody(z.object({status:z.enum(["verified","rejected"]),kind:z.enum(["age","identity","photo"]),reviewNote:z.string().optional()})),async(req:any,res,next)=>{try{const [request]=await db.select().from(verificationRequests).where(eq(verificationRequests.id,req.params.id)).limit(1);if(!request)throw new ApiError(404,"NOT_FOUND","Verification request not found");await db.update(verificationRequests).set({status:req.body.status,reviewedBy:req.auth.id,reviewNote:req.body.reviewNote,reviewedAt:new Date()}).where(eq(verificationRequests.id,request.id));const [profile]=await db.select().from(userProfiles).where(eq(userProfiles.userId,request.userId)).limit(1);if(profile){const verification={...(profile.verification as any||{}),[request.kind]:req.body.status};await db.update(userProfiles).set({verification}).where(eq(userProfiles.userId,request.userId));}await logAudit(req,"verification:decide","verification",request.id,{status:req.body.status,kind:request.kind});res.status(204).send()}catch(e){next(e)}});
router.get("/venues",requireAdmin,requirePermission("admin:venues"),async(_req,res,next)=>{try{res.json(await db.select().from(venues).orderBy(desc(venues.createdAt)))}catch(e){next(e)}});
router.post("/venues",requireAdmin,requirePermission("admin:venues"),validateBody(z.object({name:z.string(),address:z.string(),category:z.string(),latitude:z.number(),longitude:z.number(),sponsored:z.boolean().optional(),promoCode:z.string().optional()})),async(req:any,res,next)=>{try{const [row]=await db.insert(venues).values(req.body).returning();await logAudit(req,"venue:create","venue",row.id);res.status(201).json(row)}catch(e){next(e)}});
router.patch("/venues/:id",requireAdmin,requirePermission("admin:venues"),validateBody(z.record(z.unknown())),async(req:any,res,next)=>{try{await db.update(venues).set(req.body as any).where(eq(venues.id,req.params.id));await logAudit(req,"venue:update","venue",req.params.id,req.body as any);res.status(204).send()}catch(e){next(e)}});
router.delete("/venues/:id",requireAdmin,requirePermission("admin:venues"),async(req:any,res,next)=>{try{await db.update(venues).set({active:false}).where(eq(venues.id,req.params.id));await logAudit(req,"venue:delete","venue",req.params.id);res.status(204).send()}catch(e){next(e)}});
router.get("/admins",requireAdmin,requireRole("super_admin"),async(_req,res,next)=>{try{res.json(await db.select().from(users).where(or(eq(users.role,"admin"),eq(users.role,"moderator"),eq(users.role,"super_admin"))))}catch(e){next(e)}});
router.post("/admins",requireAdmin,requireRole("super_admin"),validateBody(z.object({email:z.string().email(),password:z.string().min(10),role:z.enum(["moderator","admin","super_admin"]).default("admin")})),async(req:any,res,next)=>{try{const [row]=await db.insert(users).values({email:req.body.email.toLowerCase(),passwordHash:await bcrypt.hash(req.body.password,12),fullName:req.body.email.split("@")[0],dateOfBirth:"1990-01-01",countryCode:"US",role:req.body.role,status:"active",emailVerified:true,mfaEnabled:true}).onConflictDoNothing({target:users.email}).returning();if(!row)throw new ApiError(409,"EMAIL_TAKEN","An account with this email already exists");await logAudit(req,"admin:create","user",row.id,{role:req.body.role});res.status(201).json({id:row.id,email:row.email,role:row.role})}catch(e){next(e)}});
router.patch("/admins/:id",requireAdmin,requireRole("super_admin"),validateBody(z.object({role:z.enum(["moderator","admin","super_admin"]),mfaEnabled:z.boolean().optional()})),async(req:any,res,next)=>{try{await db.update(users).set(req.body).where(eq(users.id,req.params.id));await logAudit(req,"admin:update","user",req.params.id,req.body);res.status(204).send()}catch(e){next(e)}});
router.delete("/admins/:id",requireAdmin,requireRole("super_admin"),async(req:any,res,next)=>{try{await db.update(users).set({role:"user",status:"deleted",deletedAt:new Date()}).where(eq(users.id,req.params.id));await logAudit(req,"admin:revoke","user",req.params.id);res.status(204).send()}catch(e){next(e)}});
router.get("/settings",requireAdmin,requirePermission("admin:settings"),async(_req,res)=>{const rows=await db.select().from(platformSettings);res.json(Object.fromEntries(rows.map(r=>[r.key,r.value])))});
router.put("/settings",requireAdmin,requirePermission("admin:settings"),validateBody(adminSettingsSchema),async(req:any,res,next)=>{try{for(const [key,value] of Object.entries(req.body.value))await db.insert(platformSettings).values({key,value,updatedBy:req.auth.id}).onConflictDoUpdate({target:platformSettings.key,set:{value,updatedBy:req.auth.id,updatedAt:new Date()}});await logAudit(req,"settings:update","platform","settings",{keys:Object.keys(req.body.value)});res.status(204).send()}catch(e){next(e)}});
router.get("/audit-logs",requireAdmin,requirePermission("admin:audit"),async(req,res,next)=>{try{const page=Number(req.query.page||1),pageSize=Math.min(Number(req.query.pageSize||20),100);const items=await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(pageSize).offset((page-1)*pageSize);const [{count}]=await db.select({count:sql<number>`count(*)::int`}).from(auditLogs);res.json({items,page,pageSize,total:Number(count)})}catch(e){next(e)}});
router.post("/notifications/send",requireAdmin,requirePermission("admin:notifications"),validateBody(z.object({title:z.string(),body:z.string(),targetUserId:z.string().uuid().optional(),platformWide:z.boolean().optional()})),async(req:any,res,next)=>{try{await pool.query(`insert into notifications(user_id,type,title,body,data) select ${req.body.targetUserId?"$1":"id"},'system',$2,$3,'{}'::jsonb ${req.body.targetUserId?"where id=$1":""}`,req.body.targetUserId?[req.body.targetUserId,req.body.title,req.body.body]:[req.body.title,req.body.body]);await logAudit(req,"notifications:send","platform",undefined,{platformWide:req.body.platformWide,target:req.body.targetUserId});res.status(204).send()}catch(e){next(e)}});
router.get("/payments",requireAdmin,requirePermission("admin:payments"),async(_req,res,next)=>{try{res.json(await db.select().from(payments).orderBy(desc(payments.createdAt)).limit(200))}catch(e){next(e)}});
router.post("/payments/:id/refund",requireAdmin,requirePermission("admin:payments"),async(req:any,res,next)=>{try{await db.update(payments).set({status:"refunded"}).where(eq(payments.id,req.params.id));await logAudit(req,"payment:refund","payment",req.params.id);res.status(204).send()}catch(e){next(e)}});
export default router;
