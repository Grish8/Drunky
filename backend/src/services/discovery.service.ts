import { and,eq,ne,sql,desc,gte } from "drizzle-orm";
import { db,pool } from "../database/client";
import { users,userProfiles,userLocations,userAvailability,userSwipes,matches,conversations } from "../database/schema";
import { FREE_PLAN } from "@drunky/shared";
import { ApiError } from "../middleware/error";
import { createNotification } from "./notification.service";
export async function getDiscoveryFeed(userId:string,radiusKm:number,interests?:string[],drinks?:string[]){const radius=Number.isFinite(radiusKm)?Math.min(radiusKm,FREE_PLAN.maxRadiusKm):FREE_PLAN.maxRadiusKm;const result=await pool.query(`
 select u.id,u.full_name,p.gender,p.interests,p.favorite_drinks,p.bio,ph.url as photo_url,a.status,
 st_distance(l.location,me.location)/1000 as distance_km
 from user_locations l join users u on u.id=l.user_id
 join user_profiles p on p.user_id=u.id join user_availability a on a.user_id=u.id
 join user_locations me on me.user_id=$1
 left join lateral(select url from user_photos where user_id=u.id and is_primary=true limit 1) ph on true
 where u.id<>$1 and u.status='active' and u.deleted_at is null
 and a.status='available' and st_dwithin(l.location,me.location,$2)
 and not exists(select 1 from user_swipes s where s.swiper_id=$1 and s.target_id=u.id)
 and not exists(select 1 from user_blocks b where (b.blocker_id=$1 and b.blocked_id=u.id) or (b.blocker_id=u.id and b.blocked_id=$1))
 order by distance_km limit 50`,[userId,radius*1000]);
 return result.rows.map((r:any)=>({id:r.id,displayName:r.full_name,age:25,bio:r.bio,gender:r.gender,distanceKm:Number(r.distance_km),interests:r.interests||[],drinks:r.favorite_drinks||[],availability:r.status,primaryPhotoUrl:r.photo_url||null}));}
export async function setAvailability(userId:string,status:any,radiusKm=10){await db.insert(userAvailability).values({userId,status,radiusKm}).onConflictDoUpdate({target:userAvailability.userId,set:{status,radiusKm,updatedAt:new Date()}});}
export async function updateLocation(userId:string,latitude:number,longitude:number,accuracyM?:number){await db.insert(userLocations).values({userId,latitude,longitude,accuracyM}).onConflictDoUpdate({target:userLocations.userId,set:{latitude,longitude,accuracyM,updatedAt:new Date()}});}
export async function recordSwipe(userId:string,targetId:string,direction:any){if(userId===targetId)throw new ApiError(400,"INVALID_TARGET","Cannot swipe yourself");const count=await pool.query("select count(*) from user_swipes where swiper_id=$1 and direction in ('like','super_like') and created_at>=date_trunc('day',now())",[userId]);if(direction!=="pass"&&Number(count.rows[0].count)>=FREE_PLAN.dailySwipes)throw new ApiError(429,"SWIPE_LIMIT","Daily swipe limit reached");await db.insert(userSwipes).values({swiperId:userId,targetId,direction}).onConflictDoNothing();if(direction==="pass")return {isMatch:false};const reciprocal=await db.select({id:userSwipes.id}).from(userSwipes).where(and(eq(userSwipes.swiperId,targetId),eq(userSwipes.targetId,userId),sql`${userSwipes.direction} <> 'pass'`)).limit(1);if(!reciprocal.length)return {isMatch:false};const pair=[userId,targetId].sort();const [match]=await db.insert(matches).values({userAId:pair[0],userBId:pair[1]}).onConflictDoNothing().returning();if(match){await db.insert(conversations).values({matchId:match.id}).onConflictDoNothing();await createNotification(userId,"match","It's a match!","You matched with someone.",{});await createNotification(targetId,"match","It's a match!","You matched with someone.",{});}return {isMatch:true};}
