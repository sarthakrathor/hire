import React,{useCallback,useEffect,useRef,useState} from 'react'
import {Bell,ChevronDown} from 'lucide-react'
import {db,Job,Profile,table} from './account'
import {date} from './jobs'

type Event={id:number,job:Job,kind:string}
type Note={event_id:number,is_read:boolean,matched:string[],created_at:string}
type Run={stage:number,status:string}
type Props={owner:string,profiles:Profile[],refresh:()=>Promise<Profile[]>,publish:(jobs:Job[])=>void}

export default function Inbox({owner,profiles,refresh,publish}:Props){
  const [run,setRun]=useState<Run|null>(null)
  const [notes,setNotes]=useState<Note[]>([])
  const [events,setEvents]=useState<Event[]>([])
  const [open,toggle]=useState(false)
  const [ready,loaded]=useState(false)
  const [pending,optimistic]=useState<string|null>(null)
  const [busy,lock]=useState(false)
  const [error,warn]=useState('')
  const seq=useRef(0)
  const sync=useCallback(async()=>{
    const request=++seq.current
    const [runs,history,inbox]=await Promise.all([
      db.from('discovery_runs').select('stage,status').eq('owner_id',owner).maybeSingle(),
      db.from('discovery_events').select('id,job,kind').eq('owner_id',owner).order('id'),
      db.from('notifications').select('event_id,is_read,matched,created_at').eq('owner_id',owner).order('event_id',{ascending:false})
    ])
    if(seq.current!==request)return
    if(runs.error||history.error||inbox.error){
      warn('Inbox unavailable. Refresh to retry.');publish([]);loaded(false);return
    }
    const latest=new Map<string,Job>()
    for(const e of history.data)latest.set(e.job.id,e.job)
    publish([...latest.values()])
    setEvents(history.data);setNotes(inbox.data);setRun(runs.data);loaded(true);warn('')
  },[owner,publish])
  useEffect(()=>{
    sync()
    const channel=db.channel('inbox-'+owner)
    for(const name of ['notifications','discovery_runs']){
      channel.on('postgres_changes',{event:'*',schema:'public',table:name,filter:'owner_id=eq.'+owner},sync)
    }
    channel.subscribe(status=>{if(status==='SUBSCRIBED')sync()})
    window.addEventListener('focus',sync)
    window.addEventListener('online',sync)
    return ()=>{seq.current++;window.removeEventListener('focus',sync)
      window.removeEventListener('online',sync);void db.removeChannel(channel)}
  },[owner,sync])
  useEffect(()=>{
    if(run?.status!=='queued')return
    const timer=setInterval(sync,15000)
    const stop=setTimeout(()=>clearInterval(timer),330000)
    return ()=>{clearInterval(timer);clearTimeout(stop)}
  },[run?.status,sync])
  async function change(task:()=>PromiseLike<{error:unknown}>){
    if(busy)return
    lock(true)
    try{
      const res=await task()
      if(res.error)throw Error()
      await sync()
    }catch{warn('Could not save. Refresh and try again.')}
    finally{optimistic(null);lock(false)}
  }
  const unread=notes.filter(n=>!n.is_read).length
  const mark=(id?:number)=>change(()=>{
    const q=db.from('notifications').update({is_read:true}).eq('owner_id',owner).eq('is_read',false)
    return id?q.eq('event_id',id):q
  })
  return <section className="inbox">
    <div className="row">
      <button aria-expanded={open} className="bell" onClick={()=>{toggle(!open);if(!open)sync()}}>
        <Bell size={17}/> Notifications <small aria-live="polite">{unread} unread</small><ChevronDown size={16}/>
      </button>
      {run&&<span>{run.status==='queued'?'Discovering · '+run.stage+'/3':'Demo '+run.status}</span>}
    </div>
    {error&&<p role="alert">{error}</p>}
    {open&&<>
      <p>Private in-app alerts for saved searches. Pick the profiles to notify before running the demo.</p>
      <div className="switches">
        {profiles.map(p=><label key={p.id}>
          <input type="checkbox" checked={pending===p.id?!p.alerts_enabled:p.alerts_enabled} disabled={busy} onChange={()=>change(async()=>{
            optimistic(p.id)
            const result=await table().update({alerts_enabled:!p.alerts_enabled}).eq('id',p.id)
            if(!result.error){await refresh();optimistic(null)}
            return result
          })}/>{p.name}
        </label>)}
      </div>
      {!profiles.length&&<p>Save a search to enable discovery.</p>}
      {ready&&!run&&profiles.length>0&&<>
        <p>One run per account. Three fictional jobs arrive, followed by a deadline extension and a withdrawal. Try an unfiltered profile to see all five alerts.</p>
        <button className="action" disabled={busy||!profiles.some(p=>p.alerts_enabled)}
          onClick={()=>change(()=>db.from('discovery_runs').insert({owner_id:owner}))}>Start discovery demo</button>
      </>}
      {run?.status==='complete'&&!notes.length&&<p>No jobs matched the enabled profiles.</p>}
      {unread>0&&<button disabled={busy} onClick={()=>mark()}>Mark all as read</button>}
      {notes.map(n=>{
        const e=events.find(entry=>entry.id===n.event_id)
        if(!e)return null
        return <a className="message" key={e.id} href={'#/'+e.job.id}
          onClick={()=>{if(!n.is_read)mark(e.id)}}>
          <strong>{!n.is_read&&<small>Unread</small>}{e.kind} · {e.job.title}</strong>
          {n.matched.join(', ')} · {new Date(n.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST
          {e.kind==='Deadline extended'&&' · New cutoff '+date(e.job.end)}
        </a>
      })}
    </>}
  </section>
}
