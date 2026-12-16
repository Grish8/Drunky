import jwt, { SignOptions, JwtPayload } from "jsonwebtoken";
const accessSecret=()=>process.env.JWT_ACCESS_SECRET||"change-me-access";
const refreshSecret=()=>process.env.JWT_REFRESH_SECRET||"change-me-refresh";
export interface TokenClaims extends JwtPayload{sub:string;role:string;scope:"user"|"admin";jti:string}
export function signAccessToken(payload:{sub:string;role:string;scope:"user"|"admin"},ttl=process.env.ACCESS_TOKEN_TTL||"15m"){return jwt.sign({...payload,jti:crypto.randomUUID()},accessSecret(),{expiresIn:ttl as SignOptions["expiresIn"]});}
export function signRefreshToken(payload:{sub:string;role:string;scope:"user"|"admin"},ttl=process.env.REFRESH_TOKEN_TTL||"7d"){return jwt.sign({...payload,jti:crypto.randomUUID()},refreshSecret(),{expiresIn:ttl as SignOptions["expiresIn"]});}
export function verifyAccessToken(token:string){return jwt.verify(token,accessSecret()) as TokenClaims}
export function verifyRefreshToken(token:string){return jwt.verify(token,refreshSecret()) as TokenClaims}
