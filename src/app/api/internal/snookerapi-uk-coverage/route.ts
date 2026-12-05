export const runtime="nodejs";
export const dynamic="force-dynamic";
const root="https://api.snookerapi.net/v1";
const documentId=(v:unknown,prefix:string):v is string=>typeof v==="string"&&new RegExp("^"+prefix+"_[a-z0-9]{6,32}$").test(v);
const clean=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase().replace(/\s+/g," "):"";
export async function GET(){
  if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="preview/snookerapi-uk-coverage"||Date.now()>Date.parse("2026-12-07T04:00:00Z")) return new Response(null,{status:404});
  const key=process.env.SNOOKER_LIVE_API_KEY;
  if(!key)return Response.json({configured:false},{headers:{"Cache-Control":"no-store"}});
  const provider=async(path:string)=>{
    const r=await fetch(root+path,{headers:{Authorization:"Bearer "+key,Accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
    return {status:r.status,payload:r.ok?await r.json():null};
  };
  try{
    const events=await provider("/events?q=UK+Championship&year=2026&tour=professional");
    const schedule:{id:string;name:string;start_date:string;end_date?:string}[]=Array.isArray(events.payload?.data)?events.payload.data:[];
    const candidates=schedule.filter(e=>documentId(e.id,"ev")&&clean(e.name).includes("uk championship")&&/^2026-11-(2[1-9]|30)$/.test(e.start_date)
      &&(!e.end_date||e.end_date==="2026-12-06"));
    if(candidates.length!==1)return Response.json({eventsStatus:events.status,candidates:candidates.length,availableEvents:schedule.length,sample:schedule.slice(0,4).map(({name,start_date,end_date})=>({name,start_date,end_date}))},{headers:{"Cache-Control":"no-store"}});
    const eventId:string=candidates[0].id;
    const matches=await provider("/matches?event_id="+eventId+"&stage=main&per_page=50");
    type Player={id:string;name:string};
    const list:{id:string;event?:{id:string};round:string;player_one?:Player;player_two?:Player}[]=Array.isArray(matches.payload?.data)?matches.payload.data:[];
    const teams=list.filter(m=>documentId(m.id,"mt")&&m.event?.id===eventId&&(m.round==="semi_final"||m.round==="final"));
    const options=teams.filter(m=>m.round==="final"||[clean(m.player_one?.name),clean(m.player_two?.name)].sort().join("|")==="wu yize|zhang anda");
    const checks=await Promise.all(options.slice(0,2).map(async m=>{
      const response=await provider("/matches/"+m.id+"/live");
      const d=response.payload?.data, ts=response.payload?.meta;
      const closed=Array.isArray(d?.frames_won)?d.frames_won.reduce((s:number,n:number)=>s+n,0):0;
      const rawFrames: {number:number;points_one:number;points_two:number;breaks_one?:unknown;breaks_two?:unknown}[]=Array.isArray(d?.frames)?d.frames:[];
      const frames=rawFrames.filter(f=>Number.isInteger(f.number)&&f.number>0&&f.number<=closed&&Number.isInteger(f.points_one)&&Number.isInteger(f.points_two));
      return {round:m.round,matchId:m.id,players:[m.player_one,m.player_two].map(p=>p?{id:p.id,name:p.name}:null),
        responseStatus:response.status,providerState:d?.status??null,completeFrameTally:closed,frameRows:frames.length,
        breakFields:frames.some(f=>Array.isArray(f.breaks_one)&&Array.isArray(f.breaks_two)),lagSeconds:ts?.seconds_behind??null,
        consistentId:d?.id===m.id&&d?.event?.id===eventId};
    }));
    return Response.json({configured:true,eventsStatus:events.status,matchesStatus:matches.status,eventId,drawCount:list.length,semisFinal:teams.length,checks},{headers:{"Cache-Control":"no-store"}});
  }catch{return Response.json({configured:true,check:"provider-unavailable"},{headers:{"Cache-Control":"no-store"}});}
}
