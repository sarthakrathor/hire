import React, {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,MapPin,BriefcaseBusiness,Clock3,SlidersHorizontal,ArrowUpRight,ChevronRight,X,Layers,Orbit,Waves,TrainFront,Zap,ChartColumn,GraduationCap} from 'lucide-react'
import {jobs,today,date} from './jobs'
import './style.css'

function App(){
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
  const results=active.filter(j=>query.toLowerCase().trim().split(/\s+/).every(q=>
    [j.title,j.employer,j.skills,j.city,j.id].join(' ').toLowerCase().includes(q)) &&
    Object.entries(filters).every(([k,v])=>!v || (k==='deadline'?j.end-now<=Number(v):String(j[k])===v)))
  if(sort==='Closing soon') results.sort((a,b)=>a.end-b.end)
  if(sort==='Most vacancies') results.sort((a,b)=>b.seats-a.seats)
  const reset=()=>{set({});search('')}
  const close=()=>{history.replaceState(null,'',location.pathname);route('')}
  return <>
    <header><nav><b><Layers size={27}/>hire</b><strong>Explore jobs</strong><small>Synthetic demo</small></nav></header>
    <main>
      <div className="intro"><h1>Explore opportunities</h1>
      <p>Public sector jobs across India · Fictional listings for testing only</p></div>
      <label className="search"><Search/><input type="search" aria-label="Search jobs" placeholder="Search roles, skills or organizations" value={query} onChange={e=>search(e.target.value)}/></label>
      <div className="layout">
        <aside><div className="row"><strong><SlidersHorizontal/> Filters</strong><button onClick={reset}>Clear all</button></div>
        {Object.entries(fields).map(([k,label])=><label key={k}>{label}
          <select value={filters[k]||''} onChange={e=>set({...filters,[k]:e.target.value})}>
            <option value="">Any</option>{options(k).map(v=><option key={v} value={v}>{k==='years'?v==='0'?'Fresher':v+' yr':k==='deadline'?v+' days':v}</option>)}
          </select></label>)}</aside>
        <section><div className="row toolbar"><strong aria-live="polite">{results.length} {results.length===1?'opportunity':'opportunities'}</strong>
          <select aria-label="Sort results" value={sort} onChange={e=>order(e.target.value)}>
            {['Newest first','Closing soon','Most vacancies'].map(s=><option key={s}>{s}</option>)}
          </select></div>
          {!results.length&&<article>No matching roles. <button onClick={reset}>Reset search</button></article>}
          {results.map(j=>{
            const Icon=[Layers,Waves,TrainFront,Orbit,Zap,ChartColumn][j.org]
            return <a className="card" href={'#/'+j.id} key={j.id}>
              <div className={'logo c'+j.org}><Icon size={26}/></div>
              <div className="body"><h2>{j.title} {j.start===now&&<small>New</small>}</h2>{j.employer}
              <div className="meta"><span><MapPin/>{j.city}</span><span><BriefcaseBusiness/>{j.years?j.years+'+ yrs':'Fresher'}</span><span><GraduationCap/>{j.degree}</span></div>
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
createRoot(document.getElementById('root')!).render(<App/>)
