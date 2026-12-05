// Server-only module: render this result in the homepage, never expose a public JSON feed.
import { createClient } from "@supabase/supabase-js";

const ids=["uk26-semi-2","uk26-final"] as const;
export type UkFixtureId=typeof ids[number];
export type ClosedFrame={number:number;points:[number,number];breaks?:number[];breaksByPlayer?:[number[],number[]]};
export type ClosedFrames={matchId:UkFixtureId;framesWon:[number,number];frames:ClosedFrame[];state:"live"|"final"|"last_confirmed";observedAt:string};

export function ukSnapshotClient() {
  if (typeof window!=="undefined") throw new Error("Server-only snapshot access");
  const url=process.env.NEXT_PUBLIC_CMS_SUPABASE_URL;
  const secret=process.env.SNOOKER_SYNC_SUPABASE_KEY;
  return url&&secret?createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}}):null;
}

export async function getClosedFrames(matchId:string):Promise<ClosedFrames|null>{
  if (!ids.some(id=>id===matchId)) return null;
  const db=ukSnapshotClient();
  if(!db) return null;
  try{
    const {data,error}=await db.from("uk26_closed_frames").select("snapshot").eq("fixture_id",matchId).maybeSingle();
    const s=data?.snapshot;
    if(error||!s||s.id!==matchId||!(s.status==="in_play"||s.status==="finished")||!Array.isArray(s.score)||s.score.length!==2||
      !s.score.every((v:unknown)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=19)||
      !Number.isSafeInteger(s.observedAt)||s.observedAt>Date.now()||!Array.isArray(s.frames)) return null;
    return {matchId:matchId as UkFixtureId,framesWon:s.score,frames:s.frames,state:s.status==="finished"?"final":Date.now()-s.observedAt>12*60_000?"last_confirmed":"live",observedAt:new Date(s.observedAt).toISOString()};
  }catch{return null}
}
