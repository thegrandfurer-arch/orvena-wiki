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

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rolesRu={founder:"Основатель",admin:"Администратор",participant:"Участник",editor:"Редактор",senior_editor:"Старший редактор",canon_reviewer:"Рецензент канона"};
const statusRu={pending:"На рассмотрении",approved:"Утверждено",rejected:"Отклонено"};
const roleName=v=>rolesRu[v]||v;
const statusName=v=>statusRu[v]||v;
function preview(source){
 const lines=String(source).split(/\r?\n/);let out="",code=false,list=false;
 const inline=t=>esc(t).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\x60([^\x60]+)\x60/g,"<code>$1</code>");
 for(const line of lines){
 if(line.startsWith("\x60\x60\x60")){if(list){out+="</ul>";list=false;}out+=code?"</code></pre>":"<pre><code>";code=!code;continue;}
 if(code){out+=esc(line)+"\n";continue;}
 const item=line.match(/^[-*] (.*)$/);if(item){if(!list){out+="<ul>";list=true;}out+="<li>"+inline(item[1])+"</li>";continue;}
 if(list){out+="</ul>";list=false;}
 const h=line.match(/^(#{1,6}) (.*)$/);if(h){const n=Math.min(6,h[1].length+1);out+="<h"+n+">"+inline(h[2])+"</h"+n+">";}else if(line.trim())out+="<p>"+inline(line)+"</p>";
 }
 return '<article class="preview">'+out+(list?"</ul>":"")+(code?"</code></pre>":"")+"</article>";
}
function page(title,body,csrf=""){ const nonce=random(); if(csrf)body=body.replace(/<form method="post"[^>]*>/g,tag=>tag+'<input type="hidden" name="csrf" value="'+esc(csrf)+'">');return new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — Орвенопедия</title><style>
:root{color-scheme:light dark;--bg:#f8f9fa;--panel:#fff;--ink:#202122;--muted:#54595d;--line:#c8ccd1;--link:#245b96;--accent:#eaf1fa}
@media(prefers-color-scheme:dark){:root{--bg:#17191d;--panel:#20242a;--ink:#e1e4e8;--muted:#aab1bb;--line:#414852;--link:#a8c8f2;--accent:#29384b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,sans-serif}a{color:var(--link)}header{border-bottom:1px solid var(--line);background:var(--panel);padding:12px 24px;display:flex;justify-content:space-between;align-items:center;gap:12px}header strong{font:24px Georgia,serif}header a{text-decoration:none}.layout{max-width:1440px;margin:auto;display:grid;grid-template-columns:205px minmax(0,1fr);min-height:80vh}aside{padding:24px 16px;border-right:1px solid var(--line)}aside small{color:var(--muted);text-transform:uppercase;letter-spacing:.08em}aside a{display:block;padding:7px 9px;text-decoration:none;border-radius:3px}aside a:hover,aside a:focus{background:var(--accent)}main{padding:24px 32px;min-width:0}h1,h2,h3{font-family:Georgia,serif;font-weight:normal}h1{font-size:30px;margin:0 0 20px;border-bottom:1px solid var(--line);padding-bottom:10px}h2{font-size:22px;border-bottom:1px solid var(--line);padding-bottom:5px}label{display:block;margin:12px 0}input,textarea,select,button{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);padding:7px 10px;border-radius:3px}label input:not([type=checkbox]),textarea{display:block;width:100%;margin-top:5px}textarea{min-height:7rem;resize:vertical}button{cursor:pointer;background:var(--accent);margin:4px 4px 4px 0}button:hover{border-color:var(--link)}:focus-visible{outline:2px solid var(--link);outline-offset:2px}table{border-collapse:collapse;width:100%;background:var(--panel);overflow-wrap:anywhere}td,th{border:1px solid var(--line);padding:8px;text-align:left}th{background:var(--accent)}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);padding:12px}form{margin:12px 0}.preview{background:var(--panel);border:1px solid var(--line);padding:16px;overflow-wrap:anywhere}.stats{display:flex;flex-wrap:wrap;gap:12px}.stats div{flex:1;min-width:130px;border:1px solid var(--line);background:var(--panel);padding:12px}.stats strong{display:block;font-size:23px}footer{border-top:1px solid var(--line);padding:14px 24px;color:var(--muted);text-align:right;font:italic 13px Georgia,serif}@media(max-width:700px){.layout{display:block}aside{border-right:0;border-bottom:1px solid var(--line);padding:8px;display:flex;flex-wrap:wrap;gap:4px}aside small{display:none}main{padding:16px}header{padding:10px}table{font-size:12px}td,th{padding:4px}}
</style></head><body><header><strong><a href="https://thegrandfurer-arch.github.io/orvena-wiki/">Орвенопедия</a></strong><a href="/account">Личный кабинет</a></header><div class="layout"><aside><small>Редакция</small><a href="/account">Мой профиль</a><a href="/drafts">Черновики</a><a href="/drafts/edit">Новая статья</a><a href="/proposals">Предложения</a></aside><main><h1>${esc(title)}</h1>${body}</main></div><footer>Made in Orven.</footer><script nonce="${nonce}">(()=>{const f=document.querySelector('form[data-editor]');if(!f)return;const t=f.elements.body,n=f.elements.title,c=f.elements.category,k='op-draft:'+f.dataset.owner+':'+(f.elements.id.value||'new');let dirty=false;const msg=document.getElementById('editor-status');function save(){try{sessionStorage.setItem(k,JSON.stringify({body:t.value,title:n.value,category:c.value}));msg.textContent='Резервная копия в этой вкладке сохранена';}catch{msg.textContent='Локальное сохранение недоступно';}}for(const e of [t,n,c])e.addEventListener('input',()=>{dirty=true;save();});try{const old=JSON.parse(sessionStorage.getItem(k)||'null');if(old&&(old.body!==t.value||old.title!==n.value)){const restore=document.getElementById('restore-draft');restore.hidden=false;restore.onclick=()=>{t.value=old.body;n.value=old.title;c.value=old.category;dirty=true;restore.hidden=true;save();};}}catch{}f.addEventListener('submit',()=>{dirty=false;save();});window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});for(const b of f.querySelectorAll('[data-format]'))b.onclick=()=>{const formats={bold:['**','**'],italic:['*','*'],heading:['\\n## ','\\n'],list:['\\n- ',''],code:['\\x60','\\x60'],link:['[','](https://)'],table:['\\n| Показатель | Значение |\\n| --- | --- |\\n| ',' | |\\n']};const [a,z]=formats[b.dataset.format];const start=t.selectionStart,end=t.selectionEnd;t.setRangeText(a+(t.value.slice(start,end)||'текст')+z,start,end,'select');t.focus();dirty=true;save();};const del=document.querySelector('form[action="/drafts/delete"]');if(del)del.addEventListener('submit',e=>{if(!confirm('Удалить черновик?'))e.preventDefault();else try{sessionStorage.removeItem(k);}catch{}});})();</script></body></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});}
const categories={states:"Государства",history:"История",geography:"География и города",economy:"Экономика",society:"Общество и организации",people:"Личности",science:"Наука и техника",atlas:"Атлас"};
function slug(title){const map={а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"shch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya"};return Array.from(title.toLowerCase(),c=>map[c]??c).join("").normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,100);}
function draftForm(id,path,body,error="",title="",category="",owner=""){
 const parts=path.split("/");category=category||parts[0]||"geography";if(!categories[category])category="geography";
 title=title||body.match(/^# (.+)$/m)?.[1]||parts.at(-1)?.replace(/\.md$/,"")||"";
 return '<form method="post" action="/drafts/save" data-editor data-owner="'+esc(owner)+'"><input type="hidden" name="id" value="'+esc(id)+'"><input type="hidden" name="path" value="'+esc(path)+'">'+(error?'<p role="alert" style="border-left:3px solid #b65b50;padding:10px">'+esc(error)+'</p>':'')+'<label>Название статьи<input required name="title" maxlength="150" value="'+esc(title)+'"></label><label>Раздел<select name="category">'+Object.entries(categories).map(([k,v])=>'<option value="'+k+'" '+(k===category?'selected':'')+'>'+v+'</option>').join("")+'</select></label><p>Путь файла создаётся автоматически. Существующий путь сохраняется.</p><p><button type="button" data-format="bold"><b>Ж</b></button> <button type="button" data-format="italic"><i>К</i></button> <button type="button" data-format="heading">Заголовок</button> <button type="button" data-format="list">Список</button> <button type="button" data-format="code">Код</button> <button type="button" data-format="link">Ссылка</button> <button type="button" data-format="table">Таблица</button></p><button type="button" id="restore-draft" hidden>Восстановить локальную копию</button><p id="editor-status" role="status"></p><label>Текст статьи (Markdown)<textarea name="body" maxlength="100000" style="min-height:24rem;font-family:monospace">'+esc(body)+'</textarea></label><button>Сохранить черновик</button> <button formaction="/drafts/preview">Предпросмотр</button> <button formaction="/drafts/submit">Отправить на рассмотрение</button></form>';
}

const REPO="/repos/thegrandfurer-arch/orvena-wiki";
const bytes=s=>new TextEncoder().encode(s);
function der(tag,data){const n=data.length;const len=n<128?[n]:n<256?[129,n]:[130,n>>8,n&255];return new Uint8Array([tag,...len,...data]);}
async function appToken(env,now){
 const pem=env.GITHUB_APP_PRIVATE_KEY;
 if(!pem||!env.GITHUB_APP_ID)throw Error("Publisher not configured");
 let key=Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g,"").replace(/\s/g,"")),c=>c.charCodeAt(0));
 if(pem.includes("BEGIN RSA PRIVATE KEY"))key=der(48,new Uint8Array([2,1,0,48,13,6,9,42,134,72,134,247,13,1,1,1,5,0,...der(4,key)]));
 const k=await crypto.subtle.importKey("pkcs8",key,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const data=b64(bytes(JSON.stringify({alg:"RS256",typ:"JWT"})))+"."+b64(bytes(JSON.stringify({iat:now-60,exp:now+480,iss:String(env.GITHUB_APP_ID)})));
 const jwt=data+"."+b64(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",k,bytes(data))));
 const installation=await gh(REPO+"/installation",jwt);
 const token=await gh("/app/installations/"+installation.id+"/access_tokens",jwt,"POST",{repositories:["orvena-wiki"],permissions:{contents:"write",pull_requests:"write"}});
 return token.token;
}
async function gh(path,token,method="GET",body){
 const res=await fetch("https://api.github.com"+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","User-Agent":"Orvenopedia","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 if(!res.ok){const e=Error("GitHub request failed");e.status=res.status;throw e;}return res.json();
}
async function publication(env,p,now){
 if(!/^(states|history|geography|economy|society|people|science|atlas)\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.md$/.test(p.path))throw Error("Invalid publication path");
 const token=await appToken(env,now), branch="editorial/"+p.id;
 const existing=await gh(REPO+"/pulls?state=all&head=thegrandfurer-arch:"+encodeURIComponent(branch),token);
 if(existing.length)return existing[0];
 const main=await gh(REPO+"/git/ref/heads/main",token);
 try{await gh(REPO+"/git/refs",token,"POST",{ref:"refs/heads/"+branch,sha:main.object.sha});}catch(e){if(e.status!==422)throw e;await gh(REPO+"/git/ref/heads/"+branch,token);}
 const path="/contents/docs/"+p.path;
 let old;try{old=await gh(REPO+path+"?ref="+encodeURIComponent(branch),token);}catch(e){if(e.status!==404)throw e;}
 const raw=bytes(p.body);let binary="";for(let i=0;i<raw.length;i+=8192)binary+=String.fromCharCode(...raw.subarray(i,i+8192));
 const content=btoa(binary);
 if(!old||old.content?.replace(/\s/g,"")!==content)await gh(REPO+path,token,"PUT",{message:"Editorial proposal "+p.id,content,branch,...(old?{sha:old.sha}:{})});
 return gh(REPO+"/pulls",token,"POST",{title:"Editorial proposal: "+p.path,head:branch,base:"main",body:"Approved proposal "+p.id});
}

async function securityTables(db){
 await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL)"),db.prepare("CREATE TABLE IF NOT EXISTS account_blocks (github_id INTEGER PRIMARY KEY, reason TEXT NOT NULL, expires_at INTEGER NOT NULL)")]);
}
async function throttle(db,key,now,window,limit){
 const slot=Math.floor(now/window),bucket=key+":"+slot;
 const row=await db.prepare("INSERT INTO rate_limits(bucket,hits,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits").bind(bucket,(slot+1)*window).first();
 if(now%60===0)await db.prepare("DELETE FROM rate_limits WHERE expires_at<=?").bind(now).run();
 return row.hits<=limit;
}
async function boundedForm(request){
 const reader=request.body?.getReader();if(!reader)return new FormData();
 const chunks=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1200000){await reader.cancel();return null;}chunks.push(value);}
 return new Response(new Blob(chunks),{headers:{"Content-Type":request.headers.get("Content-Type")||""}}).formData();
}
export default {async fetch(request,env){
 const url=new URL(request.url), now=Math.floor(Date.now()/1000);
 const db=env.DB;
 try {

 const path=url.pathname;
 if(["/account","/admin","/account/save","/admin/role","/drafts","/drafts/edit","/drafts/save","/drafts/delete","/drafts/preview","/drafts/submit","/proposals","/proposals/submit","/proposals/view","/proposals/comment","/proposals/review","/proposals/publish","/admin/publisher","/admin/block"].includes(path)){
 const session=cookie(request,"__Host-op_session");
 const me=session?await db.prepare("SELECT p.* FROM sessions s JOIN profiles p ON p.github_id=s.github_id WHERE s.token_hash=? AND s.expires_at>?").bind(await hash(session),now).first():null;
 if(!me) return redirect(BASE+"/auth/login");
 const csrf=await hash("csrf:"+session);
 const render=(title,body)=>page(title,body,csrf);
 const admin=me.role==="founder"||me.role==="admin";
 const reviewer=admin||["senior_editor","canon_reviewer"].includes(me.role);
 if(path.startsWith("/proposals")||path==="/drafts/submit"){
 await db.batch([
 db.prepare("CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY, author_id INTEGER NOT NULL REFERENCES profiles(github_id), path TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
 db.prepare("CREATE TABLE IF NOT EXISTS proposal_comments(id INTEGER PRIMARY KEY AUTOINCREMENT, proposal_id TEXT NOT NULL REFERENCES proposals(id), author_id INTEGER NOT NULL REFERENCES profiles(github_id), body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)")
 ]);
 }
 if(path.startsWith("/admin")&&!admin) return json({error:"Forbidden"},403);
 if(request.method==="POST"){
 const origin=request.headers.get("Origin");
 if(origin&&origin!=="null"&&origin!==BASE)return json({error:"Forbidden origin"},403);
 if(request.headers.get("Sec-Fetch-Site")==="cross-site")return json({error:"Cross-site request"},403);
 await securityTables(db);
 const blocked=await db.prepare("SELECT github_id FROM account_blocks WHERE github_id=? AND expires_at>?").bind(me.github_id,now).first();
 if(blocked)return json({error:"Account temporarily blocked"},403);
 if(!await throttle(db,"write:"+me.github_id,now,60,20))return json({error:"Too many requests"},429);
 const limits={"/proposals/submit":5,"/proposals/comment":20,"/proposals/publish":3,"/drafts/save":60,"/drafts/submit":5};
 if(limits[path]&&!await throttle(db,path+":"+me.github_id,now,3600,limits[path]))return json({error:"Hourly limit exceeded"},429);
 const f=await boundedForm(request);if(!f)return json({error:"Request too large"},413);
 if(f.get("csrf")!==csrf)return json({error:"Invalid form token; reload the page"},403);
 if(path==="/admin/block"){
 if(me.role!=="founder")return json({error:"Forbidden"},403);
 const id=Number(f.get("id")),hours=Number(f.get("hours")),reason=String(f.get("reason")||"").trim();
 const target=await db.prepare("SELECT role FROM profiles WHERE github_id=?").bind(id).first();
 if(!target||target.role==="founder"||!Number.isInteger(hours)||hours<0||hours>720||!reason||reason.length>500)return json({error:"Invalid block"},400);
 await db.batch([db.prepare("INSERT INTO account_blocks(github_id,reason,expires_at) VALUES(?,?,?) ON CONFLICT(github_id) DO UPDATE SET reason=excluded.reason,expires_at=excluded.expires_at").bind(id,reason,now+hours*3600),db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES(?,?,?)").bind(me.github_id,hours?"account:block":"account:unblock",String(id))]);
 return redirect(BASE+"/admin");
 }
 if(path==="/proposals/publish"){
 if(!admin)return json({error:"Forbidden"},403);
 const id=String(f.get("id")||"");
 const p=await db.prepare("SELECT * FROM proposals WHERE id=? AND status='approved'").bind(id).first();
 if(!p)return render("Публикация",'<p>Сначала утвердите предложение.</p><a href="/proposals">К предложениям</a>');
 let pr;try{pr=await publication(env,p,now);}catch(e){return render("Публикация недоступна",'<p>Не удалось подготовить публикацию. GitHub: '+esc(e.status||"ошибка конфигурации")+'</p><p><a href="/proposals/view?id='+encodeURIComponent(id)+'">Вернуться к предложению</a></p>');}
 await db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES(?,?,?)").bind(me.github_id,"proposal:pull_request",id+" #"+pr.number).run();
 if(me.role==="founder"){
 try{
 const token=await appToken(env,now);
 const current=await gh(REPO+"/pulls/"+Number(pr.number),token);
 if(!current.merged){
 if(current.state!=="open")throw Error("PR closed");
 const result=await gh(REPO+"/pulls/"+Number(pr.number)+"/merge",token,"PUT",{sha:current.head.sha,merge_method:"merge"});
 if(!result.merged)throw Error("Merge refused");
 }
 await db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES(?,?,?)").bind(me.github_id,"proposal:merged",id+" #"+pr.number).run();
 return render("Статья передана на публикацию",'<p>Изменения объединены с основной веткой. Дождитесь сборки сайта.</p><p><a href="https://thegrandfurer-arch.github.io/orvena-wiki/'+esc(p.path.replace(/\.md$/,"/"))+'">Открыть статью после сборки</a></p><p><a href="https://github.com/thegrandfurer-arch/orvena-wiki/actions">Проверить сборку</a></p><p><a href="/proposals/view?id='+encodeURIComponent(id)+'">К предложению</a></p>');
 }catch(e){return render("Требуется проверка публикации",'<p>Запрос создан, но автоматическое слияние не подтверждено. GitHub: '+esc(e.status||"слияние недоступно")+'</p><a href="https://github.com/thegrandfurer-arch/orvena-wiki/pull/'+Number(pr.number)+'">Проверить запрос</a>');}
 }
 return render("Запрос на публикацию",'<p>Pull request #'+esc(pr.number)+'</p><p><a href="https://github.com/thegrandfurer-arch/orvena-wiki/pull/'+Number(pr.number)+'">Открыть в GitHub</a></p><p>Статья появится после слияния и успешной сборки.</p>');
 }
 if(path==="/proposals/submit"){
 const d=await db.prepare("SELECT * FROM drafts WHERE id=? AND owner_id=?").bind(String(f.get("id")||""),me.github_id).first();
 if(!d||!d.body.trim())return json({error:"Draft unavailable or empty"},400);
 const id=crypto.randomUUID();
 await db.batch([db.prepare("INSERT INTO proposals(id,author_id,path,body) VALUES(?,?,?,?)").bind(id,me.github_id,d.path,d.body),db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES(?,?,?)").bind(me.github_id,"proposal:submit",id)]);
 return redirect(BASE+"/proposals/view?id="+id);
 }
 if(path==="/proposals/comment"||path==="/proposals/review"){
 const id=String(f.get("id")||""), body=String(f.get("body")||"").trim();
 const p=await db.prepare("SELECT * FROM proposals WHERE id=?").bind(id).first();
 if(!p)return json({error:"Not found"},404);
 if(!body||body.length>4000)return json({error:"Comment required (1-4000)"},400);
 if(path==="/proposals/review"){
 const status=String(f.get("status"));
 if(!reviewer||(p.author_id===me.github_id&&me.role!=="founder")||!["approved","rejected"].includes(status))return json({error:"Forbidden"},403);
 await db.batch([
 db.prepare("UPDATE proposals SET status=? WHERE id=? AND status='pending'").bind(status,id),
 db.prepare("INSERT INTO proposal_comments(proposal_id,author_id,body) SELECT ?,?,? WHERE changes()=1").bind(id,me.github_id,status+(p.author_id===me.github_id?" (founder self-review)":"")+": "+body),
 db.prepare("INSERT INTO audit_log(actor_id,action,target) SELECT ?,?,? WHERE changes()=1").bind(me.github_id,"proposal:"+status,id)]);
 }else await db.prepare("INSERT INTO proposal_comments(proposal_id,author_id,body) VALUES(?,?,?)").bind(id,me.github_id,body).run();
 return redirect(BASE+"/proposals/view?id="+encodeURIComponent(id));
 }
 if(["/drafts/save","/drafts/preview","/drafts/submit"].includes(path)){
 const id=String(f.get("id")||""), title=String(f.get("title")||"").trim(), category=String(f.get("category")||""), raw=String(f.get("body")||"");
 const old=id?await db.prepare("SELECT * FROM drafts WHERE id=? AND owner_id=?").bind(id,me.github_id).first():null;
 if(id&&!old)return render("Редактор статьи",draftForm("","",raw,"Черновик недоступен. Текст сохранён в форме.",title,category,me.github_id));
 const article=old?.path||category+"/"+slug(title)+".md";
 const fail=msg=>render("Редактор статьи",draftForm(id,old?.path||"",raw,msg,title,category,me.github_id));
 if(!title||title.length>150||!categories[category]||!slug(title))return fail("Укажите название статьи и выберите раздел.");
 if(raw.length>99000)return fail("Текст слишком длинный. Максимум 99 000 символов.");
 if(!raw.trim()&&path==="/drafts/submit")return fail("Напишите текст статьи перед отправкой.");
 if(!/^(states|history|geography|economy|society|people|science|atlas)\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.md$/.test(article))return fail("Недопустимый путь существующего черновика.");
 const body=raw.match(/^# /m)||raw.startsWith("---\n")?raw:"# "+title+"\n\n"+raw;
 if(path==="/drafts/preview")return render("Редактор статьи",draftForm(id,old?.path||"",raw,"",title,category,me.github_id)+"<h2>Предпросмотр</h2>"+preview(body));
 if(!id){const count=await db.prepare("SELECT COUNT(*) AS n FROM drafts WHERE owner_id=?").bind(me.github_id).first();if(count.n>=100)return fail("Достигнут лимит черновиков.");const duplicate=await db.prepare("SELECT id FROM drafts WHERE owner_id=? AND path=?").bind(me.github_id,article).first();if(duplicate)return fail("Черновик с таким названием уже существует. Откройте его в списке черновиков.");}
 const key=id||crypto.randomUUID();
 const save=db.prepare("INSERT INTO drafts(id,owner_id,path,body) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,updated_at=CURRENT_TIMESTAMP WHERE drafts.owner_id=excluded.owner_id").bind(key,me.github_id,article,body);
 if(path==="/drafts/submit"){const proposal=crypto.randomUUID();await db.batch([save,db.prepare("INSERT INTO proposals(id,author_id,path,body) VALUES(?,?,?,?)").bind(proposal,me.github_id,article,body),db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES(?,?,?)").bind(me.github_id,"proposal:submit",proposal)]);return redirect(BASE+"/proposals/view?id="+proposal);}
 await save.run();return redirect(BASE+"/drafts/edit?id="+encodeURIComponent(key));
 }
 if(path==="/drafts/delete"){
 await db.prepare("DELETE FROM drafts WHERE id=? AND owner_id=?").bind(String(f.get("id")||""),me.github_id).run();
 return redirect(BASE+"/drafts");
 }
 if(path==="/account/save"){
 const nickname=String(f.get("nickname")||"").trim(),bio=String(f.get("bio")||"");
 if(!nickname||nickname.length>60||bio.length>2000) return json({error:"Invalid profile"},400);
 await db.prepare("UPDATE profiles SET nickname=?,bio=?,public_profile=? WHERE github_id=?").bind(nickname,bio,f.get("public")==="on"?1:0,me.github_id).run();
 return redirect(BASE+"/account");
 }
 if(path==="/admin/role"){
 const id=Number(f.get("id")),role=String(f.get("role"));
 const roles=["participant","editor","senior_editor","canon_reviewer","admin"];
 if(!Number.isSafeInteger(id)||id===me.github_id||!roles.includes(role)||me.role!=="founder") return json({error:"Forbidden"},403);
 const result=await db.prepare("UPDATE profiles SET role=? WHERE github_id=? AND role!='founder'").bind(role,id).run();
 if(result.meta.changes!==1) return json({error:"User unavailable"},404);
 await db.prepare("INSERT INTO audit_log(actor_id,action,target) VALUES (?,?,?)").bind(me.github_id,"role:"+role,String(id)).run();
 return redirect(BASE+"/admin");
 }
 return json({error:"Method not allowed"},405);
 }
 if(request.method!=="GET") return json({error:"Method not allowed"},405);
 const returnPages={"/drafts/save":"/drafts","/drafts/preview":"/drafts/edit","/drafts/submit":"/drafts","/drafts/delete":"/drafts","/proposals/submit":"/proposals","/proposals/comment":"/proposals","/proposals/review":"/proposals","/proposals/publish":"/proposals","/account/save":"/account","/admin/role":"/admin","/admin/block":"/admin"};
 if(returnPages[path])return redirect(BASE+returnPages[path]);
 if(path==="/proposals"){
 const filter=url.searchParams.get("status")||"";const selected=["pending","approved","rejected"].includes(filter)?filter:"";const rows=(await db.prepare("SELECT p.id,p.path,p.status,p.created_at,u.nickname FROM proposals p JOIN profiles u ON u.github_id=p.author_id WHERE (?='' OR p.status=?) ORDER BY p.created_at DESC LIMIT 200").bind(selected,selected).all()).results;
 return render("Редакционные предложения",'<p><a href="/drafts">Создать предложение из черновика</a></p><p><a href="/proposals">Все</a> · <a href="/proposals?status=pending">На рассмотрении</a> · <a href="/proposals?status=approved">Утверждённые</a> · <a href="/proposals?status=rejected">Отклонённые</a></p><table><tr><th>Статья</th><th>Автор</th><th>Статус</th></tr>'+rows.map(p=>'<tr><td><a href="/proposals/view?id='+encodeURIComponent(p.id)+'">'+esc(p.path)+'</a></td><td>'+esc(p.nickname)+'</td><td>'+esc(statusName(p.status))+'</td></tr>').join("")+'</table>');
 }
 if(path==="/proposals/view"){
 const id=url.searchParams.get("id")||"";
 const p=await db.prepare("SELECT p.*,u.nickname FROM proposals p JOIN profiles u ON u.github_id=p.author_id WHERE p.id=?").bind(id).first();
 if(!p)return json({error:"Not found"},404);
 const comments=(await db.prepare("SELECT c.body,c.created_at,u.nickname FROM proposal_comments c JOIN profiles u ON u.github_id=c.author_id WHERE proposal_id=? ORDER BY c.id LIMIT 200").bind(id).all()).results;
 const hidden='<input type="hidden" name="id" value="'+esc(id)+'">';
 return render(p.path,'<p>'+esc(p.nickname)+' · '+esc(statusName(p.status))+'</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(p.body)+'</pre><h2>Обсуждение</h2>'+comments.map(c=>'<p><strong>'+esc(c.nickname)+'</strong> · '+esc(c.created_at)+'</p><p style="white-space:pre-wrap">'+esc(c.body)+'</p>').join("")+'<form method="post" action="/proposals/comment">'+hidden+'<label>Комментарий<textarea name="body" required maxlength="4000"></textarea></label><button>Отправить</button></form>'+(reviewer&&(p.author_id!==me.github_id||me.role==="founder")&&p.status==="pending"?'<h2>Рецензирование</h2><form method="post" action="/proposals/review">'+hidden+'<label>Обоснование<textarea name="body" required maxlength="4000"></textarea></label><button name="status" value="approved">Утвердить</button> <button name="status" value="rejected">Отклонить</button></form>':'')+(admin&&p.status==='approved'?'<form method="post" action="/proposals/publish">'+hidden+'<button>Опубликовать / подготовить PR</button></form>':'')+'<p>Утверждение не публикует статью автоматически.</p>');
 }
 if(path==="/drafts"){
 const rows=(await db.prepare("SELECT id,path,updated_at FROM drafts WHERE owner_id=? ORDER BY updated_at DESC LIMIT 200").bind(me.github_id).all()).results;
 return render("Мои черновики",'<p><a href="/drafts/edit">Создать статью</a></p><table><tr><th>Статья</th><th>Изменено</th></tr>'+rows.map(d=>'<tr><td><a href="/drafts/edit?id='+encodeURIComponent(d.id)+'">'+esc(d.path)+'</a></td><td>'+esc(d.updated_at)+'</td></tr>').join("")+'</table>');
 }
 if(path==="/drafts/edit"){
 const id=url.searchParams.get("id");
 const d=id?await db.prepare("SELECT * FROM drafts WHERE id=? AND owner_id=?").bind(id,me.github_id).first():{id:"",path:"",body:""};
 if(!d)return json({error:"Not found"},404);
 return render("Редактор статьи",draftForm(d.id,d.path,d.body,"","","",me.github_id)+(id?'<form method="post" action="/drafts/delete"><input type="hidden" name="id" value="'+esc(id)+'"><button>Удалить черновик</button></form>':''));
 }
 if(path==="/account"){
 const count=await db.prepare("SELECT COUNT(*) AS n FROM drafts WHERE owner_id=?").bind(me.github_id).first();
 return render("Личный кабинет",'<div class="stats"><div>Роль<strong>'+esc(roleName(me.role))+'</strong></div><div>Мои черновики<strong>'+Number(count.n)+'</strong></div></div><p>Участник с '+esc(me.created_at)+'</p><form method="post" action="/account/save"><label>Псевдоним<input name="nickname" maxlength="60" required value="'+esc(me.nickname)+'"></label><label>Описание<textarea name="bio" maxlength="2000">'+esc(me.bio)+'</textarea></label><label><input type="checkbox" name="public" '+(me.public_profile?'checked':'')+'> Публичный профиль</label><button>Сохранить</button></form>'+(admin?'<p><a href="/admin">Администрация</a></p>':'')+'<form method="post" action="/auth/logout"><button>Выйти</button></form>');
 }
 if(path==="/admin/publisher"){
 if(!env.GITHUB_APP_ID||!env.GITHUB_APP_PRIVATE_KEY)return render("Диагностика издателя","<p>FAIL — отсутствуют настройки приложения.</p>");
 let token;
 try{token=await appToken(env,now);}catch(e){return render("Диагностика издателя","<p>PASS — настройки присутствуют.</p><p>FAIL — получение токена приложения: "+esc(e.status||"ошибка ключа или конфигурации")+"</p>");}
 try{const repo=await gh(REPO,token);return render("Диагностика издателя","<p>PASS — настройки присутствуют.</p><p>PASS — подпись JWT и получение токена установки с запрошенными правами.</p><p>PASS — доступ к "+esc(repo.full_name)+"</p><p>Запрошены Contents: write и Pull requests: write. Фактическая запись не проверялась.</p><p>Изменений в репозитории: 0.</p>");}catch(e){return render("Диагностика издателя","<p>PASS — токен получен.</p><p>FAIL — доступ к репозиторию: "+esc(e.status||"ошибка соединения")+"</p>");}
 }
 if(path==="/admin"){
 const users=(await db.prepare("SELECT github_id,nickname,role FROM profiles ORDER BY github_id LIMIT 200").all()).results;
 const logs=(await db.prepare("SELECT actor_id,action,target,created_at FROM audit_log ORDER BY id DESC LIMIT 50").all()).results;
 return render("Администрация",'<p><a href="/admin/publisher">Проверить подключение GitHub</a></p><p>Участники (до 200)</p><table><tr><th>ID</th><th>Имя</th><th>Роль</th><th>Изменение</th></tr>'+users.map(u=>'<tr><td>'+u.github_id+'</td><td>'+esc(u.nickname)+'</td><td>'+esc(roleName(u.role))+'</td><td>'+(me.role==="founder"&&u.role!=="founder"&&u.github_id!==me.github_id?'<form method="post" action="/admin/role"><input type="hidden" name="id" value="'+u.github_id+'"><select name="role">'+["participant","editor","senior_editor","canon_reviewer","admin"].map(r=>'<option '+(r===u.role?'selected':'')+'>'+r+'</option>').join("")+'</select><button>Назначить</button></form>':'—')+'</td></tr>').join("")+'</table>'+(me.role==='founder'?'<h2>Модерация</h2><form method="post" action="/admin/block"><label>ID участника<input name="id" type="number" required></label><label>Часы блокировки (0 — снять)<input name="hours" type="number" min="0" max="720" required></label><label>Причина<input name="reason" maxlength="500" required></label><button>Применить</button></form>':'')+'<h2>Журнал</h2>'+logs.map(l=>'<p>'+esc(l.created_at)+' · '+esc(l.action)+' · '+esc(l.target)+'</p>').join(""));
 }
 return json({error:"Method not allowed"},405);
 }
 if(url.pathname==="/health"){
 await db.prepare("SELECT 1").first();
 return json({service:"Orvenopedia API",version:"0.0.3.1",status:"online",database:"connected",authentication:env.GITHUB_CLIENT_ID&&env.GITHUB_CLIENT_SECRET?"configured":"not_configured"});
 }
 if(url.pathname==="/auth/login"&&request.method==="GET"){
 if(!env.TURNSTILE_SITE_KEY||!env.TURNSTILE_SECRET_KEY)return json({error:"Login protection not configured"},503);
 const nonce=random();
 return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Вход в Орвенопедию</title><style>body{max-width:480px;margin:12vh auto;padding:1rem;font:16px system-ui}button{padding:.7rem;font:inherit}button:disabled{opacity:.5}</style><h1>Вход в Орвенопедию</h1><form id="login" method="post" action="/auth/login"><div class="cf-turnstile" data-sitekey="'+esc(env.TURNSTILE_SITE_KEY)+'" data-action="login" data-callback="ready" data-expired-callback="expired" data-error-callback="expired" data-refresh-expired="auto"></div><button id="go" disabled>Продолжить через GitHub</button><p id="status" role="status">Ожидание проверки…</p></form><script nonce="'+nonce+'">let sent=false;const go=document.getElementById("go"),status=document.getElementById("status");window.ready=()=>{if(!sent){go.disabled=false;status.textContent="Проверка пройдена";}};window.expired=()=>{go.disabled=true;if(!sent)status.textContent="Ожидание новой проверки…";};document.getElementById("login").addEventListener("submit",e=>{if(sent||go.disabled){e.preventDefault();return;}sent=true;go.disabled=true;status.textContent="Переход в GitHub…";});window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});</script><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script></html>',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+nonce+"' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'unsafe-inline'; form-action 'self' https://github.com; frame-ancestors 'none'; base-uri 'none'","Referrer-Policy":"strict-origin-when-cross-origin"}});
 }
 if(url.pathname==="/auth/login"&&request.method==="POST"){
 await securityTables(db);
 const ip=await hash(request.headers.get("CF-Connecting-IP")||"unknown");
 if(!await throttle(db,"login:"+ip,now,600,15))return json({error:"Too many login attempts"},429);
 if(!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET||!env.TURNSTILE_SECRET_KEY) return json({error:"Authentication unavailable"},503);
 const origin=request.headers.get("Origin");
 if(origin&&origin!=="null"&&origin!==BASE)return json({error:"Forbidden origin"},403);
 if(request.headers.get("Sec-Fetch-Site")==="cross-site")return json({error:"Cross-site login forbidden"},403);
 const form=await boundedForm(request);
 const proof=String(form?.get("cf-turnstile-response")||"");
 if(!proof||proof.length>2048)return json({error:"Complete anti-bot verification"},400);
 const verification=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:proof,remoteip:request.headers.get("CF-Connecting-IP")||""})});
 const verdict=await verification.json();
 if(!verdict.success&&verdict["error-codes"]?.includes("timeout-or-duplicate"))return redirect(BASE+"/auth/login?retry=1");
 if(!verification.ok||!verdict.success||verdict.hostname!==new URL(BASE).hostname||verdict.action!=="login")return json({error:"Anti-bot verification failed",http_status:verification.status,success:verdict.success===true,codes:Array.isArray(verdict["error-codes"])?verdict["error-codes"]:[],hostname:verdict.hostname||null,action:verdict.action||null,expected_hostname:new URL(BASE).hostname,expected_action:"login"},403);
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
 return redirect(BASE+"/account",[makeCookie("__Host-op_session",session,duration),makeCookie("__Host-op_state","",0)]);
 }
 if(url.pathname==="/api/me"&&request.method==="GET"){
 const session=cookie(request,"__Host-op_session");
 if(!session) return json({authenticated:false},401);
 const profile=await db.prepare("SELECT p.github_id,p.nickname,p.bio,p.avatar_url,p.role,p.created_at FROM sessions s JOIN profiles p ON p.github_id=s.github_id WHERE s.token_hash=? AND s.expires_at>?").bind(await hash(session),now).first();
 return profile?json({authenticated:true,profile}):json({authenticated:false},401);
 }
 if(url.pathname==="/auth/logout"){
 const session=cookie(request,"__Host-op_session");
 if(!session)return redirect(BASE+"/auth/login",[makeCookie("__Host-op_session","",0)]);
 const csrf=await hash("csrf:"+session);
 if(request.method==="GET")return page("Выход из аккаунта",'<p>Подтвердите завершение текущего сеанса.</p><form method="post" action="/auth/logout"><button>Выйти</button></form><p><a href="/account">Отмена</a></p>',csrf);
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 const origin=request.headers.get("Origin");
 if((origin&&origin!=="null"&&origin!==BASE)||request.headers.get("Sec-Fetch-Site")==="cross-site")return redirect(BASE+"/auth/logout");
 const f=await boundedForm(request);
 if(!f||f.get("csrf")!==csrf)return redirect(BASE+"/auth/logout");
 await db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await hash(session)).run();
 return redirect(BASE+"/auth/login",[makeCookie("__Host-op_session","",0)]);
 }
 if(url.pathname==="/") return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><title>Орвенопедия — аккаунт</title><h1>Орвенопедия</h1><p><a href="/auth/login">Войти через GitHub</a></p><p><a href="/account">Мой профиль</a></p></html>',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}});
 return json({error:"Not found"},404);
 }catch(error){return json({error:"Internal server error"},500);}
}};
