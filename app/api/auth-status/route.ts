import { NextResponse } from 'next/server';
export async function GET(){
 try {const res=await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||''},cache:'no-store'});if(!res.ok)throw Error('Auth settings unavailable');const data=await res.json();return NextResponse.json({googleEnabled:Boolean(data.external?.google)},{headers:{'Cache-Control':'no-store'}})}
 catch{return NextResponse.json({googleEnabled:false},{status:503})}
}
