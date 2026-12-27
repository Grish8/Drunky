export type Role = "user"|"moderator"|"admin"|"super_admin";
export type AccountStatus = "active"|"suspended"|"banned"|"deleted"|"pending_verification";
export type AvailabilityStatus = "available"|"later"|"offline";
export type Gender = "woman"|"man"|"nonbinary"|"other";
export type SwipeDirection = "like"|"pass"|"super_like";
export type MeetupStatus = "pending"|"accepted"|"declined"|"cancelled";
export type VerificationKind = "age"|"identity"|"photo";
export type VerificationStatus = "pending"|"verified"|"rejected";
export type ReportCategory = "harassment"|"spam"|"underage"|"fraud"|"unsafe"|"other";
export interface AuthUser { id:string; email:string; fullName:string; role:Role; status:AccountStatus; emailVerified:boolean; mfaEnabled?:boolean }
export interface PublicProfile { id:string; displayName:string; bio?:string|null; gender?:Gender|null; favoriteDrinks?:string[]; interests?:string[]; primaryPhotoUrl?:string|null; verification?:Record<VerificationKind,VerificationStatus> }
export interface DiscoveryCard { id:string; displayName:string; age:number; bio?:string|null; gender?:Gender|null; distanceKm:number; interests:string[]; drinks:string[]; availability:AvailabilityStatus; primaryPhotoUrl?:string|null }
export interface MatchDTO { id:string; user:PublicProfile; lastMessage?:string|null; unreadCount:number; matchedAt:string }
export interface MessageDTO { id:string; conversationId:string; senderId:string; text:string; imageUrl?:string|null; readAt?:string|null; createdAt:string }
export interface VenueDTO { id:string; name:string; address:string; category:string; latitude:number; longitude:number; rating?:number|null; photoUrl?:string|null; sponsored:boolean; distanceKm?:number; promoCode?:string|null }
export interface MeetupDTO { id:string; matchId:string; venueId:string; createdBy:string; scheduledAt:string; status:MeetupStatus; note?:string|null; venue?:VenueDTO }
export interface NotificationDTO { id:string; type:string; title:string; body:string; data?:Record<string,unknown>; readAt?:string|null; createdAt:string }
export interface Paginated<T>{ items:T[]; page:number; pageSize:number; total:number }
