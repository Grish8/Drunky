import type { CookieOptions, Request, Response } from "express";
const opts=(admin=false):CookieOptions=>({httpOnly:true,sameSite:"lax",secure:process.env.COOKIE_SECURE==="true",domain:process.env.COOKIE_DOMAIN||undefined,path:"/"});
export function setAuthCookies(res:Response,access:string,refresh:string,admin=false){const prefix=admin?"admin_":"";res.cookie(`${prefix}access_token`,access,opts(admin));res.cookie(`${prefix}refresh_token`,refresh,opts(admin));}
export function clearAuthCookies(res:Response,admin=false){const prefix=admin?"admin_":"";res.clearCookie(`${prefix}access_token`,opts(admin));res.clearCookie(`${prefix}refresh_token`,opts(admin));}
export function readAuthCookies(req:Request,admin=false){const prefix=admin?"admin_":"";return {accessToken:(req.cookies?.[`${prefix}access_token`]||undefined) as string|undefined,refreshToken:(req.cookies?.[`${prefix}refresh_token`]||undefined) as string|undefined};}
