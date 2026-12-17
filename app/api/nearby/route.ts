import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
type Feature = {geometry:{coordinates:[number,number]};properties:Record<string,string>};
const headers={'User-Agent':'CampusTableHackathon/1.0 (restaurant discovery prototype)','Accept':'application/json'};
const endpoint='https://photon.komoot.io';
export async function GET(request:NextRequest){
 try{
  const search=request.nextUrl.searchParams;let lat=Number(search.get('lat'));let lon=Number(search.get('lon'));let label=search.get('label')||'';
  if(!search.has('lat')||!search.has('lon')||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<-90||lat>90||lon<-180||lon>180){
   const q=(search.get('q')||'').trim();if(q.length<3||q.length>120)return NextResponse.json({error:'Enter a valid area or city.'},{status:400});
   const geo=await fetch(`${endpoint}/api/?q=${encodeURIComponent(q)}&limit=1`,{headers,signal:AbortSignal.timeout(12000),next:{revalidate:3600}});
   if(!geo.ok)throw Error('Location search is unavailable right now.');
   const result=(await geo.json()) as {features:Feature[]};const match=result.features?.[0];if(!match)return NextResponse.json({error:'Location not found. Try an area and city together.'},{status:404});
   [lon,lat]=match.geometry.coordinates;const p=match.properties;label=[p.name,p.city||p.county,p.state].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ')||q;
  }
  if(search.has('lat')&&search.has('lon')){
   try{const placeParams=new URLSearchParams({lat:String(lat),lon:String(lon),radius:'10',limit:'5'});for(const layer of ['district','locality','city'])placeParams.append('layer',layer);const placeRes=await fetch(`${endpoint}/reverse?${placeParams}`,{headers,signal:AbortSignal.timeout(10000),next:{revalidate:3600}});if(placeRes.ok){const place=(await placeRes.json()) as {features:Feature[]};const p=place.features?.[0]?.properties;if(p)label=[p.name,p.city,p.state].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}}
   catch{} if(!label||label.startsWith('Current location'))label='Your current area';
  }
  const params=new URLSearchParams({lat:String(lat),lon:String(lon),radius:'5',limit:'40'});params.append('osm_tag','amenity:restaurant');params.append('osm_tag','amenity:cafe');params.append('osm_tag','amenity:fast_food');
  const res=await fetch(`${endpoint}/reverse?${params}`,{headers,signal:AbortSignal.timeout(15000),next:{revalidate:1800}});
  if(!res.ok)throw Error('Nearby restaurants are unavailable right now.');
  const data=(await res.json()) as {features:Feature[]};const seen=new Set<string>();const restaurants=(data.features||[]).map(f=>{const p=f.properties;const [x,y]=f.geometry.coordinates;if(!p.name||!Number.isFinite(x)||!Number.isFinite(y))return null;const key=p.name.toLowerCase();if(seen.has(key))return null;seen.add(key);const km=2*6371*Math.asin(Math.sqrt(Math.sin((y-lat)*Math.PI/360)**2+Math.cos(lat*Math.PI/180)*Math.cos(y*Math.PI/180)*Math.sin((x-lon)*Math.PI/360)**2));return {id:`${p.osm_type}-${p.osm_id}`,name:p.name,cuisine:({cafe:'Café',fast_food:'Quick bites',restaurant:'Restaurant'}[p.osm_value]||'Restaurant'),address:[p.street,p.locality||p.district,p.city].filter(Boolean).join(', ')||label,distanceKm:Math.round(km*10)/10,lat:y,lon:x}}).filter((x):x is NonNullable<typeof x>=>x!==null).filter(x=>x.distanceKm<=5).sort((a,b)=>a.distanceKm-b.distanceKm).slice(0,12);
  return NextResponse.json({label:label||'Current location',restaurants,source:'OpenStreetMap contributors via Photon'},{headers:{'Cache-Control':'public, max-age=300'}});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Restaurant search failed.'},{status:502})}
}
