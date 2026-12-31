// Disposable Supabase only. No keys or user data from a hosted instance.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
const url = 'http://127.0.0.1:54321'
const key = process.env.ANON_KEY
assert(key)
async function request(path,token,method='GET',body,ok=true,mime='application/json'){
  const res = await fetch(url+path,{method,headers:{
    apikey:key,Authorization:'Bearer '+(token||key),'Content-Type':mime,
    ...(path.startsWith('/rest/')?{Prefer:'return=representation'}:{})
  },body:body===undefined?undefined:mime==='application/json'?JSON.stringify(body):body})
  const text=await res.text()
  assert.equal(res.ok,ok,method+' '+path.split('/').slice(0,4).join('/')+' status '+res.status+' '+(res.ok?'':text.slice(0,120)))
  if(!res.ok) {assert(res.status<500);return}
  return res.headers.get('content-type')?.includes('json')?JSON.parse(text):text
}
async function user(){
  const data=await request('/auth/v1/signup',null,'POST',{email:randomUUID()+'@example.org',password:randomUUID()})
  assert(data.access_token)
  return {id:data.user.id,t:data.access_token}
}
const a=await user(), b=await user()
const table='/rest/v1/search_profiles'
for (const u of [a,b]){
  for (const [i,name] of ['SE','FDE','DE'].entries())
    await request(table,u.t,'POST',{slot:i+1,name,skills:'SQL',filters:{city:'Pune'}})
  assert.equal((await request(table,u.t)).length,3)
}
const mine=await request(table,a.t)
const target=table+'?id=eq.'+mine[0].id
assert.deepEqual(await request(target,b.t),[])
assert.deepEqual(await request(target,b.t,'PATCH',{name:'Stolen'}),[])
assert.deepEqual(await request(target,b.t,'DELETE'),[])
await request(table,null,'GET',undefined,false)
for(const values of [{owner_id:b.id},{slot:7},{filters:{city:3}},{name:'se'}])
  await request(table,a.t,'POST',{slot:4,name:'Fourth',...values},false)
assert.equal((await request(target,a.t,'PATCH',{name:'Edited'}))[0].name,'Edited')
const root='/storage/v1/object/hire-cvs/'
const path=root+a.id+'/1.pdf'
const pdf='%PDF-1.4\n% synthetic test\n%%EOF'
const upload=(path,t,ok=true,mime='application/pdf',data=pdf)=>request(path,t,'POST',data,ok,mime)
await upload(path,b.t,false)
await upload(root+a.id+'/6.pdf',a.t,false)
await upload(path,a.t,false,'text/plain')
await upload(path,a.t,false,'application/pdf','x'.repeat(2097153))
await upload(path,a.t)
await upload(path,a.t,false)
assert.equal(await request(path,a.t),pdf)
await request(path,b.t,'GET',undefined,false)
await request(path,null,'GET',undefined,false)
await request(path.replace('/object/','/object/public/'),null,'GET',undefined,false)
const remove=(t)=>request(root.slice(0,-1),t,'DELETE',{prefixes:[a.id+'/1.pdf']})
assert.deepEqual(await remove(b.t),[])
const slot=table+'?slot=eq.1'
await request(slot,a.t,'DELETE',undefined,false)
const backup=await request(path,a.t)
await remove(a.t)
await request(path,a.t,'GET',undefined,false)
await upload(path,a.t,true,'application/pdf',backup)
assert.equal(await request(path,a.t),pdf)
await remove(a.t)
assert.equal((await request(slot,a.t,'DELETE')).length,1)
assert.equal((await request(table,b.t)).length,3)
console.log('PASS: two accounts, six profiles, isolation, limits, deletion and synthetic PDF restore')
