// Opt-in integration probe against the running local application, never production.
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import axios from 'axios';
import ts from 'typescript';

const base = 'http://127.0.0.1:9001';
const results = [];
function check(name, ok, detail = '') { results.push({ name, pass: Boolean(ok), detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ': '+detail : ''}`); }
async function request(path, session, method = 'GET', body, cookie) {
  const headers = {};
  if (session) headers.Authorization = `Bearer ${session.token}`;
  if (cookie) headers.Cookie = cookie;
  if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  const res = await fetch(base+path, {method, headers, body, signal: AbortSignal.timeout(15000)});
  const raw = await res.text(); let data; try { data=JSON.parse(raw); } catch { data={raw}; }
  return { status:res.status, data, cookie:res.headers.get('set-cookie')?.split(';')[0] };
}
const sessions = {};
for (const role of ['employee','other','manager','hr','admin','finance','owner']) {
  const res = await request('/v1/auth/login',null,'POST',{email:role+'@erp-test.invalid',password:'ERP-Local-Test-2026!'});
  check(`login ${role}`,res.status===200,String(res.status));
  sessions[role]={token:res.data.data?.access_token,cookie:res.cookie};
}
const paths = ['user','company','office','office-address','department','position','position-level','jobdesk','work-schedule','work-schedule-day','request-type','annual-leave-balance','permit','leave','asset','asset-category','asset-assignment','asset-file','vehicle','vehicle-usage','asset-summary/company','asset-summary/office','book/meeting-room/rooms','summary/user','summary/company','summary/attendance','business-trip/admin'];
for (const path of paths) {
  const res=await request('/v1/'+path,sessions.admin);
  check(`GET admin ${path}`,res.status===200,`${res.status} ${res.status===200?'':res.data.message||''}`);
}
for (const path of ['user/me','permit/me','permit/request-me','leave/me','leave/request-me','attendance/me','summary/attendance/me','business-trip/employee/me']) {
  const res=await request('/v1/'+path,sessions.employee); check(`GET employee ${path}`,res.status===200,String(res.status));
}
for (const kind of ['permit','leave']) {
  const list=await request(`/v1/${kind}/me`,sessions.employee);
  const record=list.data.data?.find(row=>(row.note||'').startsWith('Uji browser'));
  if (!record) { check(`browser fixture ${kind}`,false,'Create browser fixture first'); continue; }
  for (const role of ['employee','manager','admin','hr','owner','other','finance']) {
    const res=await request(`/v1/${kind}/${record.id}`,sessions[role]);
    const expected=['other','finance'].includes(role)?404:200;
    check(`${kind} detail ${role} after shared cache`,res.status===expected && (expected!==404 || res.data.data==null),String(res.status));
  }
  const anonymous=await request(`/v1/${kind}/${record.id}`);
  check(`${kind} detail anonymous`,anonymous.status===401,String(anonymous.status));
  const spoof=await request(`/v1/${kind}/${record.id}?user_id=${record.requester_id}&role=ADMIN`,sessions.other);
  check(`${kind} actor spoof rejected`,spoof.status===404,String(spoof.status));
  const denied=await request(`/v1/${kind}/${record.id}/approve`,sessions.other,'POST',{note:'Synthetic forbidden approval'});
  check(`${kind} unrelated approval rejected`,denied.status>=400 && denied.status<500,String(denied.status));
  if (kind==='permit' && record.attachments?.length) {
    const path=record.attachments[0].url;
    const url=path.startsWith('http')?path:'http://127.0.0.1:59000/erp-local/'+path.replace(/^\//,'');
    if (!url.startsWith('http://127.0.0.1:59000/') && !url.startsWith('http://localhost:59000/')) throw Error('Non-local attachment blocked');
    const res=await fetch(url); check('uploaded attachment readable',res.status===200,String(res.status));
  }
}
const exp = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL('../src/utils/token-refresh.ts',import.meta.url),'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:exp,require:createRequire(import.meta.url)});
for (const valid of [true,false]) {
  const client=axios.create({baseURL:base,timeout:15000,headers:{Authorization:'Bearer deliberately-invalid',Cookie:valid?sessions.employee.cookie:'refresh_token=invalid'}});
  let refreshes=0;
  client.interceptors.request.use(c=>{if(c.url==='/v1/auth/refresh')refreshes++;return c;});
  exp.installTokenRefresh(client,'/v1/auth/refresh','/v1/auth/login');
  const outcome=await Promise.allSettled(['/v1/user/me','/v1/permit/me','/v1/leave/me'].map(p=>client.get(p)));
  check(`real HTTP refresh ${valid?'success':'failure'} settles all requests`,outcome.every(r=>valid?r.status==='fulfilled':r.status==='rejected'&&r.reason.type==='SESSION_EXPIRED'),`refresh calls=${refreshes}`);
  check(`real HTTP refresh ${valid?'success':'failure'} one shared request`,refreshes===1,String(refreshes));
}
const malformed=await request('/v1/auth/refresh',null,'POST',undefined,'refresh_token=invalid');
check('invalid refresh rejected',malformed.status===401,String(malformed.status));
const logout=await request('/v1/auth/logout',null,'POST',undefined,sessions.other.cookie);
check('logout accepted',logout.status===200,String(logout.status));
const replay=await request('/v1/auth/refresh',null,'POST',undefined,sessions.other.cookie);
check('logout revokes previous refresh token',replay.status===401,`actual ${replay.status}`);
const compensation=await request('/v1/compensation-events',sessions.employee);
check('frontend Compensation route exists',compensation.status===200,String(compensation.status));
fs.writeFileSync(new URL('../../.local/live-api-results.json',import.meta.url),JSON.stringify({at:new Date().toISOString(),results},null,2));
console.log(`${results.filter(x=>x.pass).length}/${results.length} checks passed`);
process.exitCode=results.some(x=>!x.pass)?1:0;
