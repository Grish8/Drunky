import { useEffect,useState } from "react";
import type * as React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";

export function AdminLogin(){
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState<string|null>(null);
  const navigate=useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res: any = await api.admin.login({ email, password });
      if (res.mfaRequired) navigate('/admin/mfa');
      else navigate('/admin');
    } catch (err: any) {
      setError(err.message ?? 'Login failed. Check credentials and backend logs.');
    }
  };
  return <main className="flex min-h-screen items-center justify-center p-6"><Card className="w-full max-w-md"><h1 className="text-2xl">Admin login</h1><form className="mt-4 space-y-3" onSubmit={submit}><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="w-full rounded-button border border-border bg-background p-3"/><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" className="w-full rounded-button border border-border bg-background p-3"/>{error && (
  <div role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded p-2">
    {error}
  </div>
)}<Button className="w-full">Continue</Button></form></Card></main>
}


export function AdminMfa(){
  const [code,setCode]=useState("");
  const navigate=useNavigate();
  return <main className="flex min-h-screen items-center justify-center p-6">
    <Card>
      <h1 className="text-xl">Six-digit MFA</h1>
      <input maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,""))} className="mt-4 w-44 rounded-button border border-border bg-background p-3 text-center text-2xl tracking-widest"/>
      <Button className="ml-3" onClick={()=>api.admin.verifyMfa(code).then(()=>navigate("/admin"))}>
        Verify
      </Button>
    </Card>
      </main>}

      
export function AdminDashboard(){
  const q=useQuery({queryKey:["admin-stats"],queryFn:()=>
    api.admin.stats()});
    const s:any=q.data||{};
    const cards=[["Total users",s.total_users],["Active 24h",s.active_24h],["Available now",s.available_now],["Verified users",s.verified_users],["Matches",s.total_matches],["Messages",s.total_messages],["Meetups",s.total_meetups],["Premium",s.premium_subs]];
    const activity=s.activity||[];
    return <div><h1 className="mb-5 text-3xl font-bold">Dashboard</h1>
    <div className="grid gap-4 md:grid-cols-4">{cards.map(([l,v])=>
      <Card key={l}>
        <p className="text-sm text-muted">{l}</p>
        <b className="text-3xl">{v??0}</b>
        </Card>)}
        </div>
        <Card className="mt-5">
          <h2 className="mb-4 text-xl">30-day activity</h2>
          <div className="flex h-40 items-end gap-2">{activity.map((a:any,i:number)=>
            <div key={i} title={`${a.count}`} className="flex-1 rounded-t bg-primary" style={{height:`${Math.max(8,(a.count/Math.max(...activity.map((x:any)=>
              Number(x.count)),1))*100)}%`}}/>)}{!activity.length&&<p className="text-muted">No activity in the last 30 days</p>}
              </div>
        </Card>{Number(s.openReports||s.open_reports||0)>0&&<Card className="mt-5 border-danger"><b>{s.openReports||s.open_reports} open reports</b></Card>}
              </div>}
export function AdminUsers(){const [search,setSearch]=useState("");const [page,setPage]=useState(1);const q=useQuery({queryKey:["admin-users",search,page],queryFn:()=>api.admin.users.list({search,page,pageSize:20})});const qc=useQueryClient();const data:any=q.data||{items:[]};const act=async(id:string,action:string)=>{const reason=window.prompt("Reason (optional)")||undefined;await api.admin.users.action(id,{action,reason});qc.invalidateQueries({queryKey:["admin-users"]})};return <div><h1 className="mb-5 text-3xl font-bold">Users</h1><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search users" className="mb-4 rounded-button border border-border bg-background p-3"/><div className="overflow-auto"><table className="w-full text-left"><thead><tr className="text-muted"><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.items.map((u:any)=><tr key={u.id} className="border-t border-border"><td className="py-3">{u.fullName}</td><td>{u.email}</td><td>{u.role}</td><td>{u.status}</td><td className="space-x-1"><Button variant="secondary" onClick={()=>act(u.id,"suspend")}>Suspend</Button><Button variant="danger" onClick={()=>act(u.id,"ban")}>Ban</Button><Button onClick={()=>act(u.id,"restore")}>Restore</Button></td></tr>)}</tbody></table></div><div className="mt-4 flex gap-2"><Button variant="secondary" onClick={()=>setPage(p=>Math.max(1,p-1))}>Previous</Button><Button onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>}
export function AdminReports(){const q=useQuery({queryKey:["admin-reports"],queryFn:()=>api.admin.reports.list({})});const qc=useQueryClient();return <div><h1 className="mb-5 text-3xl font-bold">Reports</h1>{((q.data||[]) as any[]).map(r=><Card key={r.id} className="mb-3"><b>{r.category}</b><p className="text-muted">{r.description}</p><div className="mt-3 flex gap-2"><input id={`resolution-${r.id}`} placeholder="Resolution" className="flex-1 rounded-button border border-border bg-background p-2"/><select id={`action-${r.id}`} className="rounded-button border border-border bg-background p-2"><option value="none">No action</option><option>suspend</option><option>ban</option><option>delete</option></select><Button onClick={()=>{const resolution=(document.getElementById(`resolution-${r.id}`) as HTMLInputElement).value;const actionOnTarget=(document.getElementById(`action-${r.id}`) as HTMLSelectElement).value;api.admin.reports.resolve(r.id,{resolution,actionOnTarget}).then(()=>qc.invalidateQueries({queryKey:["admin-reports"]}))}}>Resolve</Button></div></Card>)}</div>}
export function AdminVerifications(){const q=useQuery({queryKey:["admin-verifications"],queryFn:()=>api.admin.verifications.list({})});const qc=useQueryClient();return <div><h1 className="mb-5 text-3xl font-bold">Verifications</h1>{((q.data||[]) as any[]).map(v=><Card key={v.id} className="mb-3 flex items-center justify-between"><div><b>{v.kind}</b><p className="text-muted">{v.status}</p></div><div className="space-x-2"><Button onClick={()=>api.admin.verifications.decide(v.id,{status:"verified",kind:v.kind}).then(()=>qc.invalidateQueries({queryKey:["admin-verifications"]}))}>Approve</Button><Button variant="danger" onClick={()=>api.admin.verifications.decide(v.id,{status:"rejected",kind:v.kind}).then(()=>qc.invalidateQueries({queryKey:["admin-verifications"]}))}>Reject</Button></div></Card>)}</div>}
export function AdminVenues(){const q=useQuery({queryKey:["admin-venues"],queryFn:()=>api.admin.venues.list({})});const qc=useQueryClient();const [form,setForm]=useState({name:"",address:"",category:"",latitude:0,longitude:0,sponsored:false,promoCode:""});return <div><h1 className="mb-5 text-3xl font-bold">Venues</h1><Card className="mb-5"><form className="grid gap-2 md:grid-cols-3" onSubmit={e=>{e.preventDefault();api.admin.venues.create(form).then(()=>qc.invalidateQueries({queryKey:["admin-venues"]}))}}>{Object.entries(form).map(([k,v])=><label key={k} className="text-sm capitalize">{k==="sponsored"?<input type="checkbox" checked={v as boolean} onChange={e=>setForm(p=>({...p,[k]:e.target.checked}))}/>:<input type={k.includes("itude")?"number":"text"} value={v as string|number} onChange={e=>setForm(p=>({...p,[k]:k.includes("itude")?Number(e.target.value):e.target.value}))} className="mt-1 w-full rounded-button border border-border bg-background p-2"/>}</label>)}<Button type="submit">Create</Button></form></Card>{((q.data||[]) as any[]).map(v=><Card key={v.id} className="mb-3 flex justify-between"><div><b>{v.name}</b><p className="text-muted">{v.address}</p></div><Button variant="danger" onClick={()=>api.admin.venues.delete(v.id).then(()=>qc.invalidateQueries({queryKey:["admin-venues"]}))}>Delete</Button></Card>)}</div>}
export function AdminAdmins(){const q=useQuery({queryKey:["admin-admins"],queryFn:()=>api.admin.admins.list()});const qc=useQueryClient();const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [role,setRole]=useState("admin");return <div><h1 className="mb-5 text-3xl font-bold">Administrators</h1><Card className="mb-5 flex gap-2"><input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} className="flex-1 rounded-button border border-border bg-background p-3"/><input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} className="flex-1 rounded-button border border-border bg-background p-3"/><select value={role} onChange={e=>setRole(e.target.value)} className="rounded-button border border-border bg-background p-3"><option>moderator</option><option>admin</option><option>super_admin</option></select><Button onClick={()=>api.admin.admins.create({email,password,role}).then(()=>qc.invalidateQueries({queryKey:["admin-admins"]}))}>Create</Button></Card>{((q.data||[]) as any[]).map(a=><Card key={a.id} className="mb-3 flex justify-between"><span>{a.email} · {a.role}</span><Button variant="danger" onClick={()=>api.admin.admins.revoke(a.id).then(()=>qc.invalidateQueries({queryKey:["admin-admins"]}))}>Revoke</Button></Card>)}</div>}
export function AdminSettings(){const q=useQuery({queryKey:["admin-settings"],queryFn:()=>api.admin.settings.get()});const [text,setText]=useState("{}");useEffect(()=>{if(q.data)setText(JSON.stringify(q.data,null,2))},[q.data]);return <div><h1 className="mb-5 text-3xl font-bold">Platform settings</h1><Card><textarea className="h-96 w-full rounded-button border border-border bg-background p-4 font-mono" value={text} onChange={e=>setText(e.target.value)}/><Button className="mt-3" onClick={()=>api.admin.settings.update({value:JSON.parse(text)})}>Save settings</Button></Card></div>}
export function AdminAuditLogs(){const q=useQuery({queryKey:["admin-audit"],queryFn:()=>api.admin.auditLogs({page:1,pageSize:50})});const d:any=q.data||{items:[]};return <div><h1 className="mb-5 text-3xl font-bold">Audit logs</h1><div className="overflow-auto"><table className="w-full"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Metadata</th></tr></thead><tbody>{d.items.map((a:any)=><tr key={a.id} className="border-t border-border"><td className="py-3">{new Date(a.createdAt).toLocaleString()}</td><td>{a.actorId||"-"}</td><td>{a.action}</td><td>{a.targetType}:{a.targetId}</td><td className="text-xs">{JSON.stringify(a.metadata)}</td></tr>)}</tbody></table></div></div>}
