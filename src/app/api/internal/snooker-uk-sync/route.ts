import { timingSafeEqual } from "node:crypto";
import { ukSnapshotClient } from "@/lib/snooker/getClosedFrames";
import { syncFixture } from "@/lib/snooker/snooker-live-provider.mjs";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const windows=[
  {siteId:"uk26-semi-2",round:"semi_final",opensAt:Date.parse("2026-12-05T19:00:00Z"),closesAt:Date.parse("2026-12-06T04:00:00Z")},
  {siteId:"uk26-final",round:"final",opensAt:Date.parse("2026-12-06T13:00:00Z"),closesAt:Date.parse("2026-12-07T04:00:00Z")},
] as const;

function isAuthorized(req:Request){
  const secret=process.env.CRON_SECRET;
  const auth=req.headers.get("authorization");
  if(!secret||secret.length<24||!auth) return false;
  const expected=Buffer.from("Bearer "+secret),actual=Buffer.from(auth);
  return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
export async function GET(req:Request){
  if(!isAuthorized(req)) return new Response(null,{status:404});
  if(!process.env.SNOOKER_LIVE_API_KEY) return new Response(null,{status:204});
  const now=Date.now();
  const slot=windows.find(w=>now>=w.opensAt&&now<w.closesAt);
  if(!slot) return new Response(null,{status:204});
  const db=ukSnapshotClient();
  if(!db) return new Response(null,{status:204});
  try {
    const config=JSON.parse(process.env.SNOOKER_UK26_FIXTURE_IDS??"{}");
    const ids=config?.[slot.siteId];
    if(!ids || !Array.isArray(ids.playerIds) || ids.playerIds.length!==2 || !ids.playerIds.every((id:unknown)=>typeof id==="string"&&/^pl_[a-z0-9]{6,32}$/.test(id)) || ids.playerIds[0]===ids.playerIds[1]) return new Response(null,{status:204});
    const fixture={...slot, eventId:ids.eventId,matchId:ids.matchId,playerIds:ids.playerIds};
    await syncFixture(fixture,{store:{
      async read(siteId:string){
        const {data,error}=await db.from("uk26_closed_frames").select("snapshot").eq("fixture_id",siteId).maybeSingle();
        if(error) throw new Error("Snapshot unavailable");
        return data?.snapshot??null;
      },
      async reserve(){
        const {data,error}=await db.rpc("uk26_reserve_slot");
        return !error&&data===true;
      },
      async pauseUntil(ms:number){await db.rpc("uk26_pause_sync",{until_ms:ms});},
      async writeIfNewer(id:string,snapshot:unknown){
        const {data,error}=await db.rpc("uk26_save_snapshot",{fixture:id,payload:snapshot});
        return !error&&data===true;
      },
    }});
    return new Response(null,{status:204});
  } catch { return new Response(null,{status:503}); }
}
