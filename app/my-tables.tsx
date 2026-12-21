'use client';
import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Copy, MapPin, RefreshCw, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type MyPlan = {plan_id:string;invite_token:string;restaurant_name:string;area:string;slot_at:string;target_size:number;price_paise:number;meetup_tag:string;plan_status:string;my_role:'host'|'guest';my_status:string|null;accepted_count:number};

export default function MyTables({onSignIn}:{onSignIn:()=>void}) {
 const [userId,setUserId]=useState<string|null>(null);
 const [plans,setPlans]=useState<MyPlan[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [invite,setInvite]=useState('');
 const [notice,setNotice]=useState('');
 const load=useCallback(async()=>{
  const {data:{user}}=await supabase.auth.getUser();
  setUserId(user?.id||null);
  if(!user){setPlans([]);setLoading(false);return}
  const {data,error:requestError}=await supabase.rpc('list_my_private_tables');
  setPlans(data||[]);setError(requestError?.message||'');setLoading(false);
 },[]);
 useEffect(()=>{load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{load()});const timer=window.setInterval(load,30000);return()=>{subscription.unsubscribe();window.clearInterval(timer)}},[load]);
 function openInvite(){const match=invite.trim().match(/(?:\/invite\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[/?#].*)?$/i);if(!match){setNotice('Paste a valid invitation link.');return}window.location.assign(`/invite/${match[1]}`)}
 async function copy(token:string){const url=`${window.location.origin}/invite/${token}`;try{await navigator.clipboard.writeText(url);setNotice('Invitation link copied.')}catch{setNotice(`Copy this link: ${url}`)}}
 return <section className="section dashboard real-tables"><span className="kicker">YOUR PLANS</span><h1>My tables<span className="orange-dot">.</span></h1><p className="dashboard-sub">Track the meals you host and the invitations you have requested.</p>{notice&&<p className="host-message" role="status">{notice}</p>}
  <div className="my-tables-actions"><a className="primary" href="/host">Host a table <ArrowRight size={17}/></a><button className="nearby-refresh" onClick={load}><RefreshCw size={15}/> Refresh status</button></div>
  <div className="join-panel"><label htmlFor="invite-link">Have an invitation link?</label><div><input id="invite-link" value={invite} onChange={e=>setInvite(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')openInvite()}} placeholder="Paste your table invitation link"/><button onClick={openInvite}>Open invitation <ArrowRight size={16}/></button></div></div>
  {loading?<div className="nearby-message">Loading your tables…</div>:!userId?<div className="nearby-message">Sign in with Google to see your hosted tables and requests. <button onClick={onSignIn}>Sign in</button></div>:error?<div className="nearby-message">Could not load your tables: {error} <button onClick={load}>Try again</button></div>:plans.length===0?<div className="nearby-message">No tables yet. Host a group meal or open an invitation link to join one.</div>:<div className="my-table-grid">{plans.map(plan=><article className="my-table-card" key={`${plan.my_role}-${plan.plan_id}`}><div className="my-table-top"><span className="sample-label">{plan.my_role==='host'?'HOSTING':'INVITED GUEST'}</span><strong>{plan.plan_status==='cancelled'?'Cancelled':new Date(plan.slot_at)<new Date()?'Past meal':plan.my_role==='host'?'Open':plan.my_status==='accepted'?'Seat accepted':plan.my_status==='declined'?'Request declined':'Waiting for host'}</strong></div><h2>{plan.restaurant_name}</h2><p><MapPin size={15}/>{plan.area}</p><p>{new Date(plan.slot_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</p><div className="my-table-facts"><span><Users size={15}/>{plan.accepted_count+1} / {plan.target_size} accepted</span><span>₹{plan.price_paise/100} estimated per person</span></div><div className="my-table-links"><a href={plan.my_role==='host'?'/host':`/invite/${plan.invite_token}`}>{plan.my_role==='host'?'Manage guests':'View invitation'} <ArrowRight size={15}/></a>{plan.my_role==='host'&&<button onClick={()=>copy(plan.invite_token)}><Copy size={15}/> Copy link</button>}</div></article>)}</div>}
 </section>
}
