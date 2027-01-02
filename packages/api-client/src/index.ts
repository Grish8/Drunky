export class ApiError extends Error {
  constructor(public status:number, public code:string, message:string, public details?:unknown){super(message);this.name="ApiError";}
}
export interface ApiClientOptions { baseUrl:string; socketUrl:string; credentials:"include"|"omit"; tokenStorage?:{get():string|null;set(token:string):void;clear():void}; onUnauthorized?:()=>void }
export class ApiClient {
  constructor(private options:ApiClientOptions){}
  private async request<T>(method:string,path:string,body?:unknown,params?:Record<string,unknown>):Promise<T>{
    const url=new URL(path.replace(/^\//,""),this.options.baseUrl.endsWith("/")?this.options.baseUrl:this.options.baseUrl+"/");
    if(params)Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=="")url.searchParams.set(k,String(v));});
    const headers:Record<string,string>={"Accept":"application/json"};
    if(body!==undefined&&!(body instanceof FormData))headers["Content-Type"]="application/json";
    const token=this.options.tokenStorage?.get();if(token)headers.Authorization=`Bearer ${token}`;
    const res=await fetch(url.toString(),{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body),credentials:this.options.credentials});
    if(res.status===401){this.options.onUnauthorized?.();}
    if(!res.ok){let payload:any={};try{payload=await res.json()}catch{}throw new ApiError(res.status,payload.code||"HTTP_ERROR",payload.message||res.statusText,payload.details);}
    if(res.status===204)return undefined as T;return await res.json();
  }
  get<T>(path:string,params?:Record<string,unknown>):Promise<T>{return this.request("GET",path,undefined,params)}
  post<T>(path:string,body?:unknown,params?:Record<string,unknown>):Promise<T>{return this.request("POST",path,body,params)}
  patch<T>(path:string,body?:unknown,params?:Record<string,unknown>):Promise<T>{return this.request("PATCH",path,body,params)}
  put<T>(path:string,body?:unknown,params?:Record<string,unknown>):Promise<T>{return this.request("PUT",path,body,params)}
  delete<T>(path:string,body?:unknown,params?:Record<string,unknown>):Promise<T>{return this.request("DELETE",path,body,params)}
}
export function createDrunkyApi(client:ApiClient){
  return {
    auth:{register:(body:any)=>client.post("/api/auth/register",body),login:(body:any)=>client.post("/api/auth/login",body),logout:()=>client.post("/api/auth/logout"),me:()=>client.get("/api/auth/me"),verifyEmail:(token:string)=>client.post("/api/auth/verify-email",{token}),requestReset:(email:string)=>client.post("/api/auth/password-reset/request",{email}),resetPassword:(token:string,password:string)=>client.post("/api/auth/password-reset/confirm",{token,password})},
    profile:{getMe:()=>client.get("/api/profile/me"),updateMe:(body:any)=>client.patch("/api/profile/me",body),uploadPhoto:(form:FormData)=>client.post("/api/profile/photos",form),deleteAccount:()=>client.delete("/api/profile/account")},
    discovery:{feed:(params:any)=>client.get("/api/discovery/feed",params),availability:(body:any)=>client.post("/api/discovery/availability",body),location:(body:any)=>client.post("/api/discovery/location",body),swipe:(body:any)=>client.post("/api/discovery/swipe",body)},
    matches:{list:()=>client.get("/api/matches"),unmatch:(id:string)=>client.delete(`/api/matches/${id}`)},
    chat:{conversations:()=>client.get("/api/chat/conversations"),messages:(id:string,page=1)=>client.get(`/api/chat/conversations/${id}/messages`,{page})},
    venues:{nearby:(params:any)=>client.get("/api/venues/nearby",params)},
    meetups:{list:()=>client.get("/api/meetups"),create:(body:any)=>client.post("/api/meetups",body),respond:(id:string,status:string)=>client.post(`/api/meetups/${id}/respond`,{status}),cancel:(id:string)=>client.post(`/api/meetups/${id}/cancel`)},
    notifications:{list:()=>client.get("/api/notifications"),read:(id:string)=>client.post(`/api/notifications/${id}/read`),readAll:()=>client.post("/api/notifications/read-all"),preferences:{get:()=>client.get("/api/notifications/preferences"),update:(body:any)=>client.put("/api/notifications/preferences",body)}},
    safety:{report:(body:any)=>client.post("/api/safety/reports",body),block:(targetId:string)=>client.post("/api/safety/blocks",{targetId}),unblock:(targetId:string)=>client.delete(`/api/safety/blocks/${targetId}`),trustedContacts:{list:()=>client.get("/api/safety/trusted-contacts"),create:(body:any)=>client.post("/api/safety/trusted-contacts",body)}},
    billing:{plans:()=>client.get("/api/billing/plans"),subscribe:(provider:"stripe"|"mpesa"|"mock")=>client.post("/api/billing/subscribe",{provider}),payments:()=>client.get("/api/billing/payments")},
    admin:{
      login:(body:any)=>client.post("/api/admin/auth/login",body),verifyMfa:(code:string)=>client.post("/api/admin/auth/mfa",{code}),me:()=>client.get("/api/admin/auth/me"),
      stats:()=>client.get("/api/admin/stats"),
      users:{list:(params:any)=>client.get("/api/admin/users",params),get:(id:string)=>client.get(`/api/admin/users/${id}`),action:(id:string,body:any)=>client.post(`/api/admin/users/${id}/action`,body),create:(body:any)=>client.post("/api/admin/users",body),update:(id:string,body:any)=>client.patch(`/api/admin/users/${id}`,body),remove:(id:string)=>client.delete(`/api/admin/users/${id}`)},
      reports:{list:(params:any)=>client.get("/api/admin/reports",params),resolve:(id:string,body:any)=>client.post(`/api/admin/reports/${id}/resolve`,body)},
      verifications:{list:(params:any)=>client.get("/api/admin/verifications",params),decide:(id:string,body:any)=>client.post(`/api/admin/verifications/${id}/decide`,body)},
      venues:{list:(params:any)=>client.get("/api/admin/venues",params),create:(body:any)=>client.post("/api/admin/venues",body),update:(id:string,body:any)=>client.patch(`/api/admin/venues/${id}`,body),delete:(id:string)=>client.delete(`/api/admin/venues/${id}`)},
      admins:{list:()=>client.get("/api/admin/admins"),create:(body:any)=>client.post("/api/admin/admins",body),update:(id:string,body:any)=>client.patch(`/api/admin/admins/${id}`,body),revoke:(id:string)=>client.delete(`/api/admin/admins/${id}`)},
      settings:{get:()=>client.get("/api/admin/settings"),update:(body:any)=>client.put("/api/admin/settings",body)},
      auditLogs:(params:any)=>client.get("/api/admin/audit-logs",params),
      notifications:{send:(body:any)=>client.post("/api/admin/notifications/send",body)},
      payments:{list:(params:any)=>client.get("/api/admin/payments",params),refund:(id:string)=>client.post(`/api/admin/payments/${id}/refund`,{})}
    }
  };
}
