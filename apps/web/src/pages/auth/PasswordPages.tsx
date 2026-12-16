import { useState } from "react";import { useSearchParams } from "react-router-dom";import { api } from "../../lib/api";import { Card } from "../../components/ui/card";import { Button } from "../../components/ui/button";
export function PasswordPages({mode}:{mode:"forgot"|"reset"}) {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [params]=useSearchParams();
  const [done,setDone]=useState(false);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <h1>{mode==="forgot"?"Reset your password":"Choose a new password"}</h1>
        {done ? <p className="mt-4">Request completed.</p> :
          <form className="mt-5 space-y-3" onSubmit={async e=>{
            e.preventDefault();
            if(mode==="forgot") await api.auth.requestReset(email);
            else await api.auth.resetPassword(params.get("token")||"",password);
            setDone(true);
          }}>
            {mode==="forgot" ?
              <input type="email" required className="w-full rounded-button border border-border bg-background p-3" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
              : <input type="password" required className="w-full rounded-button border border-border bg-background p-3" placeholder="New password" value={password} onChange={e=>setPassword(e.target.value)}/>
            }
            <Button className="w-full">{mode==="forgot"?"Send reset link":"Update password"}</Button>
          </form>
        }
      </Card>
    </main>
  );
}
export default PasswordPages;
