import rateLimit from "express-rate-limit";
export const generalLimiter=rateLimit({windowMs:60_000,max:300,standardHeaders:true,legacyHeaders:false});
export const authLimiter=rateLimit({windowMs:15*60_000,max:20,standardHeaders:true,legacyHeaders:false});
export const chatLimiter=rateLimit({windowMs:10_000,max:30,standardHeaders:true,legacyHeaders:false});
export const swipeLimiter=rateLimit({windowMs:60_000,max:120,standardHeaders:true,legacyHeaders:false});
