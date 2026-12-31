import React,{useEffect,useRef,useState} from 'react'
import {db,bucket,table,Profile} from './account'
import type {User} from '@supabase/supabase-js'

type Props={
  user:User|null, profiles:Profile[], current?:Profile,
  query:string, filters:Record<string,string>,
  refresh:()=>Promise<Profile[]>, select:(p?:Profile)=>void, close:()=>void
}
export default function Panel({user,profiles,current,query,filters,refresh,select,close}:Props){
  const modal=useRef<HTMLDialogElement>(null)
  const [busy,lock]=useState(false)
  const [message,say]=useState('')
  const [email,setEmail]=useState('')
  const [name,setName]=useState(current?.name||'')
  const [skills,setSkills]=useState(current?.skills||'')
  const [experience,setExperience]=useState(current?.experience?.toString()??'')
  const [hasCV,found]=useState<boolean|null>(null)
  const path=user&&current?user.id+'/'+current.slot+'.pdf':''
  useEffect(()=>{
    modal.current?.showModal()
    if(path)bucket.list(user!.id).then(({data,error})=>{
      if(error)say('Could not verify the PDF. Reopen this panel to retry.')
      else found(data.some(f=>f.name===current!.slot+'.pdf'))
    })
  },[path])
  async function run(task:()=>Promise<void>){
    if(busy)return
    lock(true);say('')
    try{await task()}catch(e){say(e instanceof Error?e.message:'Operation failed. Refresh and try again.')}
    finally{lock(false)}
  }
  async function login(){
    const {error}=await db.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:'https://hire-five-eta.vercel.app/'}})
    if(error)throw error
    say('Check your email. Open the latest link in this browser to finish signing in.')
  }
  async function save(){
    if(!name.trim())throw Error('Give this search a name.')
    const payload={name:name.trim(),skills:skills.trim(),experience:experience===''?null:Number(experience),keywords:query.trim(),filters}
    const slot=[1,2,3,4,5,6].find(i=>!profiles.some(p=>p.slot===i))
    if(!current&&!slot)throw Error('All six slots are in use.')
    const {data,error}=await (current?table().update(payload).eq('id',current.id):table().insert({...payload,slot})).select().single()
    if(error)throw Error(error.code==='23505'?'That name or profile slot is already in use.':error.message)
    await refresh();select(data);close()
  }
  async function remove(){
    if(!current||!confirm('Delete this saved search?'))return
    const {error}=await table().delete().eq('id',current.id).select().single()
    if(error)throw Error(error.message)
    await refresh();select();close()
  }
  async function upload(file:File){
    if(file.size>2097152||file.type!=='application/pdf'||await file.slice(0,5).text()!=='%PDF-')
      throw Error('Choose a PDF up to 2 MiB.')
    const {error}=await bucket.upload(path,file,{contentType:'application/pdf',upsert:false,cacheControl:'0'})
    if(error)throw error
    found(true);say('Private PDF uploaded.')
  }
  async function download(){
    const {data,error}=await bucket.download(path)
    if(error)throw error
    const a=document.createElement('a')
    a.href=URL.createObjectURL(data);a.download='hire-profile-'+current!.slot+'.pdf';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  async function erase(){
    if(!confirm('Permanently remove this PDF? Keep a backup first.'))return
    const {error}=await bucket.remove([path])
    if(error)throw error
    found(false);say('PDF removed.')
  }
  return <dialog className="account" ref={modal} aria-label="Personal workspace" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="row"><small>Personal beta</small><button disabled={busy} onClick={close}>Close</button></div>
    <fieldset disabled={busy}>
    {!user?<form onSubmit={e=>{e.preventDefault();run(login)}}>
      <h2>Sign in to Hire</h2><p>Save searches and keep a separate CV for each role. Email links are currently limited to Supabase project team members.</p>
      <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <button className="action">Email me a sign-in link</button>
    </form>:<>
      <div className="row"><span>{user.email}</span><button onClick={()=>run(async()=>{
        const {error}=await db.auth.signOut({scope:'local'})
        if(error)throw error
      })}>Sign out</button></div>
      <form onSubmit={e=>{e.preventDefault();run(save)}}>
        <h2>{current?'Edit profile':'Save a search'}</h2>
        <p>Uses the current dashboard search and filters. Select Explore to start a new profile.</p>
        <p className="summary">{[query,...Object.values(filters)].filter(Boolean).join(' · ')||'All active jobs'}</p>
        <label>Profile name<input required maxLength={48} placeholder="Software engineering" value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>My experience in years<input type="number" min="0" max="80" placeholder="Any" value={experience} onChange={e=>setExperience(e.target.value)}/></label>
        <label>Preferred skills, separated by commas<input maxLength={300} placeholder="React, SQL" value={skills} onChange={e=>setSkills(e.target.value)}/></label>
        <p>Experience excludes roles above your level. Matching skills improve rank.</p>
        <button className="action">{current?'Save changes':'Save profile'}</button>
      </form>
      <h3>Private CV</h3>
      <p>One PDF up to 2 MiB. Use sample files during the beta. Keep your own backup. Files are never submitted to employers.</p>
      {!current?<p>Save this profile first, then select Edit profile to attach a PDF.</p>:
        hasCV===null?<p>Checking storage…</p>:hasCV?
        <div className="row"><button onClick={()=>run(download)}>Download PDF</button><button className="urgent" onClick={()=>run(erase)}>Remove PDF</button></div>:
        <><input aria-label="Upload CV" type="file" accept="application/pdf" onChange={e=>{
          const f=e.target.files?.[0];e.target.value='';if(f)run(()=>upload(f))
        }}/><button className="urgent" onClick={()=>run(remove)}>Delete profile</button></>}
    </>}
    </fieldset>
    <p role="status">{busy?'Working…':message}</p>
  </dialog>
}
