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
for(const u of [a,b])for(const slot of [1,2])await request(table,u.t,'POST',{slot,name:'Profile '+slot})
const runs='/rest/v1/discovery_runs', events='/rest/v1/discovery_events', alerts='/rest/v1/notifications'
await request(table+'?slot=gt.0',a.t,'PATCH',{filters:{}})
await request(runs,b.t,'POST',{owner_id:a.id},false)
await request(runs,a.t,'POST',{owner_id:a.id})
await request(runs,a.t,'POST',{owner_id:a.id},false)
await request(alerts,null,'GET',undefined,false)
for(let attempt=0;attempt<45;attempt++){
  const [r]=await request(runs,a.t)
  if(r.status==='complete')break
  await new Promise(resolve=>setTimeout(resolve,2000))
}
assert.equal((await request(runs,a.t))[0].status,'complete')
for(const endpoint of [runs,events,alerts])assert.deepEqual(await request(endpoint,b.t),[])
const inbox=await request(alerts,a.t)
assert.equal(inbox.length,5)
assert(inbox.every(n=>n.matched.length===2))
const row=alerts+'?event_id=eq.'+inbox[0].event_id
assert.deepEqual(await request(row,b.t,'PATCH',{is_read:true}),[])
assert.equal((await request(row,a.t,'PATCH',{is_read:true}))[0].is_read,true)
await request(row,a.t,'PATCH',{matched:['fake']},false)
const records=await request(events,a.t)
const lag=records.map(r=>Date.parse(r.dispatched_at)-Date.parse(r.created_at)).sort((x,y)=>x-y)
console.log('DISCOVERY',JSON.stringify({events:records.length,bytes:Buffer.byteLength(JSON.stringify(records)),p50ms:lag[2],p95ms:lag[4],oldestPending:records.filter(r=>!r.dispatched_at).length}))
