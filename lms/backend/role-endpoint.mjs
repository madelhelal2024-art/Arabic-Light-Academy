// Server-side role discovery for the future authenticated client.
// No role provided by browser is trusted. No service-role key used.
// Requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in server environment.
// Preview only until integration/security tests pass.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method_not_allowed'})}
 const base=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)return res.status(503).json({error:'not_configured'});
 const token=req.headers.authorization;
 if(typeof token!=='string'||!/^Bearer [^\\s]+$/.test(token))return res.status(401).json({error:'unauthenticated'});
 const headers={apikey:key,Authorization:token};
 try{
  const auth=await fetch(new URL('/auth/v1/user',base),{headers,signal:AbortSignal.timeout(8000)});
  if(!auth.ok)return res.status(auth.status===401||auth.status===403?401:502).json({error:'auth_check_failed'});
  const user=await auth.json();
  if(!user.id||typeof user.id!=='string')return res.status(401).json({error:'unauthenticated'});
  const url=new URL('/rest/v1/ala_profiles',base);url.searchParams.set('select','id,display_name,role,enabled,timezone');url.searchParams.set('id','eq.'+user.id);url.searchParams.set('enabled','eq.true');
  const profile=await fetch(url,{headers,signal:AbortSignal.timeout(8000)});
  if(!profile.ok)return res.status(502).json({error:'profile_check_failed'});
  const rows=await profile.json();const p=rows.length===1?rows[0]:null;
  const routes={student:'/lms/student/',instructor:'/lms/teacher/',admin:'/lms/admin/'};
  if(!p||!p.enabled||!Object.hasOwn(routes,p.role))return res.status(403).json({error:'access_denied_or_mfa_required'});
  return res.status(200).json({id:p.id,name:p.display_name,role:p.role,timezone:p.timezone,route:routes[p.role]});
 }catch{return res.status(502).json({error:'upstream_unavailable'})}
}
