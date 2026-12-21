'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock3, MapPin, RefreshCw, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type PublicPlan = { invite_token:string; restaurant_name:string; area:string; slot_at:string; target_size:number; price_paise:number; meetup_tag:string; host_name:string; accepted_count:number };

export default function RealTables({location}:{location:string}) {
 const [plans,setPlans]=useState<PublicPlan[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [allAreas,setAllAreas]=useState(false);
 const load=useCallback(async()=>{const {data,error:requestError}=await supabase.rpc('discover_public_table_plans');setPlans(data||[]);setError(requestError?.message||'');setLoading(false)},[]);
 useEffect(()=>{load();const timer=window.setInterval(load,30000);return()=>window.clearInterval(timer)},[load]);
 const city=useMemo(()=>{const parts=location.split(',').map(x=>x.trim()).filter(Boolean);return (parts.length>1?parts[parts.length-2]:parts[0]||'').toLocaleLowerCase()},[location]);
 const nearby=useMemo(()=>plans.filter(p=>!city||p.area.toLocaleLowerCase().includes(city)),[plans,city]);
 const visible=allAreas?plans:nearby;
 return <section className="section real-open-tables" id="real-tables"><div className="section-top"><div><span className="kicker">REAL GROUP MEALS</span><h2>Tables you can actually join<span className="orange-dot">.</span></h2><p>These plans were published by hosts. Request a seat and track the host's decision in My tables.</p></div><button className="nearby-refresh" onClick={load}><RefreshCw size={15}/> Refresh</button></div>
  <div className="real-table-filter"><button className={!allAreas?'selected':''} onClick={()=>setAllAreas(false)}>Around {city||'you'}</button><button className={allAreas?'selected':''} onClick={()=>setAllAreas(true)}>All locations</button></div>
  {loading?<div className="nearby-message">Loading open tables…</div>:error?<div className="nearby-message">Could not load real tables: {error} <button onClick={load}>Try again</button></div>:visible.length?<div className="real-table-grid">{visible.map(plan=><article className="real-table-card" key={plan.invite_token}><div className="real-table-card-top"><span className="sample-label">OPEN GROUP TABLE</span><strong>₹{plan.price_paise/100} <small>estimated / person</small></strong></div><h3>{plan.restaurant_name}</h3><p><MapPin size={15}/>{plan.area}</p><p><Clock3 size={15}/>{new Date(plan.slot_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</p><p><Users size={15}/>{plan.accepted_count+1} of {plan.target_size} accepted · hosted by {plan.host_name}</p><span className="real-table-tag">{plan.meetup_tag}</span><a className="open-table-action" href={`/invite/${plan.invite_token}`}>Request a seat <ArrowRight size={17}/></a></article>)}</div>:<div className="nearby-message">{plans.length&&!allAreas?'No published tables around this location yet. Try All locations or host your own.':'No hosts have published an open table yet. Create one and switch on “Show this table in Explore” to make it joinable.'} <a href="/host">Host a table <ArrowRight size={14}/></a></div>}
 </section>
}
