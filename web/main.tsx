import React, {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,MapPin,BriefcaseBusiness,Clock3,SlidersHorizontal,ArrowUpRight,ChevronRight,X,Layers,Orbit,Waves,TrainFront,Zap,ChartColumn,GraduationCap} from 'lucide-react'
import Inbox from './Inbox'
import {jobs as fixtures,today,date} from './jobs'
import './style.css'
import {db,callback,match,table,Profile} from './account'
import type {User} from '@supabase/supabase-js'
import Panel from './Panel'

// Editorial links only. Never mix these with simulated applications or alerts.
function OfficialReference(){
  const [instant,setInstant]=useState(Date.now)
  const start=Date.parse('2026-12-31T17:36:00Z')
  const retirement=Date.parse('2027-01-08T08:30:00+05:30')
  useEffect(()=>{
    const refresh=()=>setInstant(Date.now())
    const next=instant<start?start:retirement
    const timer=next>instant?setTimeout(refresh,Math.min(next-instant,2147483647)):undefined
    window.addEventListener('focus',refresh)
    return ()=>{clearTimeout(timer);window.removeEventListener('focus',refresh)}
  },[instant])
  if(instant<start||instant>=retirement)return null
  return <section className="official" aria-label="Official recruitment reference">
    <small>Official link · Manual review</small>
    <h2>NESAC walk-in interviews · Umiam, Meghalaya</h2>
    <p>6–8 January 2027, tentative. Reporting at 8:30 am IST. Each post has its own date.</p>
    <p>Source · NESAC via ISRO, checked 31 Dec 2026. Amendments could not be confirmed. Check NESAC before travelling.</p>
    <div>
      <a href="https://www.isro.gov.in/media_isro/pdf/recruitmentNotice/2026/Dec/AdvertisementNESAC_15122026.pdf" target="_blank" rel="noopener noreferrer">Read ISRO-hosted notice (PDF) ↗</a>
      <a href="https://nesac.gov.in/career/" target="_blank" rel="noopener noreferrer">Check NESAC updates ↗</a>
    </div>
  </section>
}

function Session({notice}:{notice:string}){
  const [user,change]=useState<User|null>(null)
  useEffect(()=>{
    const {data}=db.auth.onAuthStateChange((event,session)=>change(session?.user??null))
    return ()=>data.subscription.unsubscribe()
  },[])
  return <App key={user?.id||'guest'} user={user} notice={notice}/>
}

function App({user,notice}:{user:User|null,notice:string}){
  const [discovered,publish]=useState<typeof fixtures>([])
  const jobs=[...discovered,...fixtures].sort((a,b)=>b.start-a.start)
  const [profiles,list]=useState<Profile[]>([])
  const [mode,view]=useState('')
  const [panel,show]=useState(false)
  const [problem,warn]=useState(notice)
  const current=profiles.find(p=>p.id===mode)
  async function refresh(){
    const {data,error}=await table().select('*').eq('owner_id',user!.id).order('slot')
    if(error)throw Error('Cannot load profiles. Please refresh or sign in again.')
    list(data);warn('')
    return data as Profile[]
  }
  useEffect(()=>{if(user)refresh().catch(e=>warn(e.message))},[])
  function select(p?:Profile){
    search(p?.keywords||'');set(p?.filters||{});view(p?.id||'');order(p?'Best match':'Newest first')
  }
  const [now,tick]=useState(today)
  const [query,search]=useState('')
  const [filters,set]=useState<Record<string,string>>({})
  const [sort,order]=useState('Newest first')
  const [hash,route]=useState(location.hash)
  const modal=useRef<HTMLDialogElement>(null)
  const [,id,page]=hash.split('/')
  const selected=jobs.find(j=>j.id===id)
  const active=jobs.filter(j=>!j.withdrawn && j.end>=now && j.start<=now)
  const valid=active.find(j=>j===selected)
  useEffect(()=>{
    const refresh=()=>tick(today())
    const sync=()=>{refresh();route(location.hash)}
    const timer=setInterval(refresh,15000)
    window.addEventListener('focus',refresh)
    window.addEventListener('hashchange',sync)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('hashchange',sync)}
  },[])
  useEffect(()=>{
    if(selected) modal.current?.showModal()
    else modal.current?.close()
    modal.current?.scrollTo(0,0)
  },[selected,page])
  const fields={city:'Location',employer:'Organization',degree:'Qualification',years:'Minimum experience',mode:'Application mode',deadline:'Closing within'}
  function options(k:string){
    return k==='deadline'?['3','7','14','30']:[...new Set(active.map(j=>String(j[k])))].sort()
  }
  const draft={keywords:query,filters,experience:current?.experience??null,skills:current?.skills||''}
  const combined=mode==='all'
  const reasons=new Map<string,string[]>()
  const scores=new Map<string,number>()
  const results=active.filter(j=>{
    if(match(j,draft,now)===null)return false
    if(!combined&&!current)return true
    const labels:string[]=[]
    for(const p of combined?profiles:[{...current!,...draft}]){
      const hits=match(j,p,now)
      if(hits===null)continue
      scores.set(j.id,Math.max(scores.get(j.id)||0,hits.length))
      labels.push([p.name,...hits].join(' · '))
    }
    reasons.set(j.id,labels)
    return labels.length>0
  })
  if(sort==='Best match')results.sort((a,b)=>(scores.get(b.id)||0)-(scores.get(a.id)||0))
  if(sort==='Closing soon') results.sort((a,b)=>a.end-b.end)
  if(sort==='Most vacancies') results.sort((a,b)=>b.seats-a.seats)
  const reset=()=>select()
  const close=()=>{history.replaceState(null,'',location.pathname);route('')}
  return <>
    <header><nav><b><Layers size={27}/>hire</b><strong>Explore jobs</strong><small>Personal beta</small>
      <button className="authButton" onClick={()=>show(true)}>{user?'My account':'Sign in'}</button></nav></header>
    <main>
      <div className="intro"><h1>Explore opportunities</h1>
      <p>Public sector jobs across India</p></div>
      <OfficialReference/>
      <h2 className="demoHeading">Demo search · Fictional listings and alerts</h2>
      {problem&&<p role="alert">{problem}</p>}
      {user&&<div className="profiles">
        <button aria-pressed={!mode} onClick={reset}>Explore</button>
        {profiles.map(p=><button key={p.id} aria-pressed={mode===p.id} onClick={()=>select(p)}>{p.name}</button>)}
        {profiles.length>1&&<button aria-pressed={combined} onClick={()=>{reset();view('all');order('Best match')}}>All matches</button>}
        <button className="save" onClick={()=>show(true)}>{current?'Edit profile':'+ Save search'}</button>
      </div>}
      {user&&<Inbox owner={user.id} {...{profiles,refresh,publish}}/>}
      {panel&&<Panel {...{user,profiles,current,query,filters,refresh,select}} close={()=>show(false)}/>}
      <label className="search"><Search/><input type="search" maxLength={160} aria-label="Search jobs" placeholder="Search roles, skills or organizations" value={query} onChange={e=>search(e.target.value)}/></label>
      <div className="layout">
        <aside><div className="row"><strong><SlidersHorizontal/> Filters</strong><button onClick={reset}>Clear all</button></div>
        {Object.entries(fields).map(([k,label])=><label key={k}>{label}
          <select value={filters[k]||''} onChange={e=>set({...filters,[k]:e.target.value})}>
            <option value="">Any</option>{options(k).map(v=><option key={v} value={v}>{k==='years'?v==='0'?'Fresher':v+' yr':k==='deadline'?v+' days':v}</option>)}
          </select></label>)}</aside>
        <section><div className="row toolbar"><strong aria-live="polite">{results.length} {results.length===1?'opportunity':'opportunities'}</strong>
          <select aria-label="Sort results" value={sort} onChange={e=>order(e.target.value)}>
            {(current||combined?['Best match','Newest first','Closing soon','Most vacancies']:['Newest first','Closing soon','Most vacancies']).map(s=><option key={s}>{s}</option>)}
          </select></div>
          {!results.length&&<article>No matching roles. <button onClick={reset}>Reset search</button></article>}
          {results.map(j=>{
            const Icon=[Layers,Waves,TrainFront,Orbit,Zap,ChartColumn][j.org]
            return <a className="card" href={'#/'+j.id} key={j.id}>
              <div className={'logo c'+j.org}><Icon size={26}/></div>
              <div className="body"><h2>{j.title} {j.id.startsWith('SIM-')&&<small>Discovery demo</small>} {j.start===now&&<small>New</small>}</h2>{j.employer}
              <div className="meta"><span><MapPin/>{j.city}</span><span><BriefcaseBusiness/>{j.years?j.years+'+ yrs':'Fresher'}</span><span><GraduationCap/>{j.degree}</span></div>
              {reasons.get(j.id)?.map(reason=><p className="reason" key={reason}>Matched {reason}</p>)}
              <div className="tags">{j.skills.split(', ').map(s=><em key={s}>{s}</em>)}</div></div>
              <div className="right"><span className={j.end-now<=3?'urgent':''}><Clock3/>Closes {date(j.end)}</span>
              <p>{j.seats} {j.seats===1?'opening':'openings'}</p><strong>View details <ChevronRight/></strong></div>
            </a>
          })}
        </section>
      </div>
    </main>
    <dialog ref={modal} onCancel={close} aria-label="Opportunity details">
      <div className="row"><small>Synthetic demo</small><button aria-label="Close" onClick={close}><X/></button></div>
      {selected&&<><h2>{selected.title}</h2>{selected.employer} · {selected.id}
        {!valid?<p>This opportunity is no longer available.</p>:page==='application'?
          <><h3>Simulated application</h3><p>A live listing would open the recruiting organization’s verified website. This demo collects no information.</p><a href={'#/'+id}>Back to details</a></>:
          <><p>{selected.city} · {selected.seats} vacancies · {selected.mode}</p>
          <h3>Eligibility</h3>{selected.degree} · {selected.years} years minimum experience<p>{selected.skills}</p>
          <h3>{selected.mode==='Walk-in'?'Walk-in date':'Application window'}</h3>
          <p>{selected.mode==='Online'&&date(selected.start)+' – '}{date(selected.end)} (IST)</p>
          {selected.mode==='Online'?<a className="action" href={'#/'+id+'/application'} onClick={e=>{if(today()>selected.end){e.preventDefault();tick(today())}}}>Preview application <ArrowUpRight/></a>:<p>In-person attendance only. This fictional event has no venue.</p>}</>}
      </>}
    </dialog>
  </>
}
const root=createRoot(document.getElementById('root')!)
callback().catch(()=>'Sign-in failed. Please try again.').then(notice=>root.render(<Session notice={notice}/>))
