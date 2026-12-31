import {createClient} from '@supabase/supabase-js'
import type {jobs} from './jobs'

// Browser publishable key only. The database and bucket enforce access.
export const db=createClient('https://curmnfdslosurjszkxlb.supabase.co',
  'sb_publishable_r4QR3BgSAVqMSwgouHNg8Q_eEe820YS',
  {auth:{flowType:'pkce',detectSessionInUrl:false}})
export const bucket=db.storage.from('hire-cvs')
export const table=()=>db.from('search_profiles')
export type Criteria={keywords:string,filters:Record<string,string>,experience:number|null,skills:string}
export type Profile=Criteria & {alerts_enabled:boolean,name:string,slot:number,id:string,owner_id:string}
export type Job=typeof jobs[number]
export function match(j:Job,c:Criteria,now:number){
  const text=[j.title,j.employer,j.skills,j.city,j.id].join(' ').toLowerCase()
  if(!c.keywords.toLowerCase().trim().split(/\s+/).every(q=>text.includes(q))) return null
  if(c.experience!==null && j.years>c.experience) return null
  if(!Object.entries(c.filters).every(([k,v])=>!v || (k==='deadline'?j.end-now<=Number(v):String(j[k])===v))) return null
  const wanted=new Set(c.skills.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean))
  return j.skills.split(', ').filter(s=>wanted.has(s.toLowerCase()))
}

// A callback is processed once. Remove the single-use code before rendering.
export async function callback(){
  const u=new URL(location.href)
  const code=u.searchParams.get('code')
  if(!code && !u.searchParams.has('error') && !u.hash.startsWith('#error=')) return ''
  history.replaceState(null,'',u.pathname)
  if(code){
    const {error}=await db.auth.exchangeCodeForSession(code)
    if(!error)return ''
  }
  return 'That link could not be verified. Request a new link and open it in this browser.'
}
