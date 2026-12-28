const BASE = "https://orvena-api.thegrandfurer.workers.dev";
const CALLBACK = BASE + "/auth/callback";
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const digest = async v => new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)));
const hash = async v => Array.from(await digest(v), b=>b.toString(16).padStart(2,"0")).join("");
const cookie = (r,n) => (r.headers.get("Cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(n+"="))?.slice(n.length+1);
const makeCookie = (n,v,a) => n+"="+v+"; Path=/; Max-Age="+a+"; HttpOnly; Secure; SameSite=Lax";
const json = (d,status=200) => Response.json(d,{status,headers:{"Cache-Control":"no-store"}});
function redirect(location,cookies=[]){
 const headers=new Headers({Location:location,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
 for(const c of cookies) headers.append("Set-Cookie",c);
 return new Response(null,{status:303,headers});
}
export default {async fetch(request,env){
 const url=new URL(request.url), now=Math.floor(Date.now()/1000);
 const db=env.DB;
 try {
 if(url.pathname==="/health"){
 await db.prepare("SELECT 1").first();
 return json({service:"Orvenopedia API",version:"0.0.3.1",status:"online",database:"connected",authentication:env.GITHUB_CLIENT_ID&&env.GITHUB_CLIENT_SECRET?"configured":"not_configured"});
 }
 if(url.pathname==="/auth/login"&&request.method==="GET"){
 if(!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET) return json({error:"Authentication unavailable"},503);
 const state=random(), verifier=random();
 await db.prepare("DELETE FROM oauth_states WHERE expires_at <= ?").bind(now).run();
 await db.prepare("INSERT INTO oauth_states (state_hash,code_verifier,expires_at) VALUES (?,?,?)").bind(await hash(state),verifier,now+600).run();
 const params=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,redirect_uri:CALLBACK,state,code_challenge:b64(await digest(verifier)),code_challenge_method:"S256"});
 return redirect("https://github.com/login/oauth/authorize?"+params,[makeCookie("__Host-op_state",state,600)]);
 }
 if(url.pathname==="/auth/callback"&&request.method==="GET"){
 const state=url.searchParams.get("state"),code=url.searchParams.get("code");
 if(!state||!code||cookie(request,"__Host-op_state")!==state) return json({error:"Invalid OAuth state"},400);
 const saved=await db.prepare("DELETE FROM oauth_states WHERE state_hash = ? AND expires_at > ? RETURNING code_verifier").bind(await hash(state),now).first();
 if(!saved) return json({error:"Authorization expired"},400);
 const tr=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri:CALLBACK,code_verifier:saved.code_verifier})});
 const token=await tr.json();
 if(!tr.ok||!token.access_token) return json({error:"GitHub authorization failed"},401);
 const ur=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+token.access_token,Accept:"application/vnd.github+json","User-Agent":"Orvenopedia"}});
 const user=await ur.json();
 if(!ur.ok||!Number.isSafeInteger(user.id)||!user.login) return json({error:"GitHub profile unavailable"},401);
 await db.prepare("INSERT INTO profiles (github_id,nickname,avatar_url,role) VALUES (?,?,?,'participant') ON CONFLICT(github_id) DO NOTHING").bind(user.id,user.login,user.avatar_url||null).run();
 const previous=cookie(request,"__Host-op_session");
 if(previous) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await hash(previous)).run();
 await db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();
 const session=random(), duration=604800;
 await db.prepare("INSERT INTO sessions (token_hash,github_id,created_at,expires_at) VALUES (?,?,?,?)").bind(await hash(session),user.id,now,now+duration).run();
 return redirect(BASE+"/api/me",[makeCookie("__Host-op_session",session,duration),makeCookie("__Host-op_state","",0)]);
 }
 if(url.pathname==="/api/me"&&request.method==="GET"){
 const session=cookie(request,"__Host-op_session");
 if(!session) return json({authenticated:false},401);
 const profile=await db.prepare("SELECT p.github_id,p.nickname,p.bio,p.avatar_url,p.role,p.created_at FROM sessions s JOIN profiles p ON p.github_id=s.github_id WHERE s.token_hash=? AND s.expires_at>?").bind(await hash(session),now).first();
 return profile?json({authenticated:true,profile}):json({authenticated:false},401);
 }
 if(url.pathname==="/auth/logout"&&request.method==="POST"){
 if(request.headers.get("Origin")!==BASE) return json({error:"Forbidden"},403);
 const session=cookie(request,"__Host-op_session");
 if(session) await db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await hash(session)).run();
 return redirect(BASE,[makeCookie("__Host-op_session","",0)]);
 }
 if(url.pathname==="/") return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><title>Орвенопедия — аккаунт</title><h1>Орвенопедия</h1><p><a href="/auth/login">Войти через GitHub</a></p><p><a href="/api/me">Мой профиль</a></p><form method="post" action="/auth/logout"><button>Выйти</button></form></html>',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}});
 return json({error:"Not found"},404);
 }catch(error){return json({error:"Internal server error"},500);}
}};
