import { createContext,useContext,useEffect,useState,type ReactNode } from "react";
import { api } from "../lib/api";
type User={id:string;email:string;fullName:string;role:string;status:string;emailVerified:boolean};
const Ctx=createContext<{user:User|null;loading:boolean;refresh:()=>Promise<void>;logout:()=>Promise<void>}>({user:null,loading:true,refresh:async()=>{},logout:async()=>{}});
export function AuthProvider({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);const refresh=async()=>{try{setUser(await api.auth.me() as User)}catch{setUser(null)}finally{setLoading(false)}};const logout=async()=>{await api.auth.logout();setUser(null)};useEffect(()=>{refresh()},[]);return <Ctx.Provider value={{user,loading,refresh,logout}}>{children}</Ctx.Provider>}
export const useAuth=()=>useContext(Ctx);
