import {ChevronDown, Trophy} from "lucide-react";
import Image from "next/image";
import {getClosedFrames} from "@/lib/snooker/getClosedFrames";
import TournamentFrameRefresh from "./TournamentFrameRefresh";
import {playerPortraits} from "./playerPortraits";
import {championship} from "./tournamentSnapshot";
import {semiTwoCheckpoint} from "./ukCompletedSemiFrames";
import {framesForFixture, historicalRounds, type ArchiveMatch, type FramePoints, type ArchiveRound} from "./ukChampionshipArchive";

const zone="Asia/Tehran";
const dateFormatter=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:zone,weekday:"long",day:"numeric",month:"long"});
const timeFormatter=new Intl.DateTimeFormat("fa-IR",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const dayKeyFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const digits=new Intl.NumberFormat("fa-IR");
const f=(n:number)=>digits.format(n);


function dayKey(value:Date|number){
  const parts=Object.fromEntries(dayKeyFormatter.formatToParts(value).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join("-");
}

type Names=readonly [string,string];
type Score=readonly [number,number];

function initials(name:string){
  return name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]??"").join("‌");
}

function MatchLine({names,short,score,compact=false,provisional=false}:{names:Names;short?:Names;score?:Score;compact?:boolean;provisional?:boolean}){
  return <div dir="rtl" className="grid min-w-0 w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
    {([0,1] as const).map(i=>{const portrait=playerPortraits[names[i]];return <div key={i} className={`row-start-1 min-w-0 items-center gap-1.5 ${i===0?"col-start-1 flex":"col-start-3 flex flex-row-reverse text-left"}`}>
      <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--surface)] text-[10px] font-black text-[var(--green)] ${compact?"size-6":"size-8"}`} aria-hidden="true">
        {short?.[i]??initials(names[i])}
        {portrait&&<Image src={portrait.src} alt="" width={32} height={32} unoptimized className="absolute inset-0 size-full object-cover"/>}
      </span>
      <span className="min-w-0 break-words text-xs font-bold leading-5">{names[i]}</span>
    </div>})}
    <span dir="rtl" aria-label={score?`${provisional?"نتیجهٔ فریم‌های پایان‌یافته":"نتیجهٔ نهایی"}: ${names[0]} ${f(score[0])}، ${names[1]} ${f(score[1])}`:"نتیجه ثبت نشده"} className="col-start-2 row-start-1 inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[var(--surface)] px-1.5 py-1 text-xs font-black tabular-nums">
      {score?<><bdi>{f(score[0])}</bdi><span aria-hidden="true">–</span><bdi>{f(score[1])}</bdi></>:"–"}
    </span>
  </div>;
}

function FrameTable({names,frames}:{names:Names;frames?:readonly FramePoints[]}){
  if(!frames?.length)return <p className="py-2 text-xs leading-6 text-[var(--muted)]">ریز امتیاز فریم‌های این بازی هنوز ثبت نشده است.</p>;
  return <table dir="rtl" className="w-full table-fixed border-collapse text-center text-xs tabular-nums">
    <caption className="pb-2 text-right font-bold text-[var(--ink)]">امتیاز هر فریم</caption>
    <thead className="text-[var(--muted)]"><tr className="border-b border-[var(--edge)]">
      <th scope="col" className="w-[18%] py-1.5">فریم</th>
      <th scope="col" className="break-words px-1 py-1.5 leading-5">{names[0]}</th>
      <th scope="col" className="break-words px-1 py-1.5 leading-5">{names[1]}</th>
    </tr></thead>
    <tbody>{frames.map(([a,b],i)=><tr key={i} data-frame-number={i+1} className="border-b border-[var(--edge)] last:border-b-0">
      <th scope="row" className="py-1.5 text-[var(--muted)]">{f(i+1)}</th>
      <td className={a>b?"font-black text-[var(--green)]":""}>{f(a)}</td>
      <td className={b>a?"font-black text-[var(--green)]":""}>{f(b)}</td>
    </tr>)}</tbody>
  </table>;
}

function ArchivedMatch({match}:{match:ArchiveMatch}){
  return <li data-archive-match-id={match.id} className="border-b border-[var(--edge)] last:border-b-0">
    <details className="group/match">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-2 focus-visible:outline-2 focus-visible:outline-[var(--green)] [&::-webkit-details-marker]:hidden">
        <MatchLine names={match.names} score={match.score} compact/>
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-[var(--muted)] group-open/match:rotate-180"/>
      </summary>
      <div className="border-t border-[var(--edge)] bg-[var(--surface)] px-3 py-2"><FrameTable names={match.names} frames={match.frames}/></div>
    </details>
  </li>;
}

const SYNC_WINDOW=8*60*60*1000;

export default async function HomeTournamentCard(){
  const now=Date.now();
  const today=dayKey(now);
  const refreshEnabled=Boolean(process.env.SNOOKER_SYNC_SUPABASE_KEY&&process.env.SNOOKER_LIVE_API_KEY);
  const candidates=championship.fixtures.filter(match=>!match.result&&(match.id==="uk26-semi-2"||match.id==="uk26-final")
    &&match.sessions.some(({at})=>now>=Date.parse(at)&&now-Date.parse(at)<SYNC_WINDOW));
  const synced=await Promise.all(candidates.map(async match=>[match.id,await getClosedFrames(match.id)] as const));
  const records=new Map(synced);
  const lastRefreshAt=refreshEnabled?Math.max(0,...candidates.filter(match=>records.get(match.id)?.state!=="final").flatMap(match=>match.sessions.map(({at})=>Date.parse(at)+SYNC_WINDOW))):0;
  const scheduled=championship.fixtures.map(match=>{
    const todaySessions=match.sessions.filter(session=>dayKey(new Date(session.at))===today);
    // Keep the late UK semifinal visible across local midnight while the final score is pending.
    // This is a limited display window, not evidence of a live status from any feed.
    const carryOver=!match.result&&match.id==="uk26-semi-2"&&todaySessions.length===0
      &&match.sessions.some(({at})=>{
        const start=Date.parse(at);
        return now>=start&&now-start<8*60*60*1000;
      });
    return {...match,carryOver,sessions:carryOver?match.sessions:todaySessions};
  }).filter(match=>match.sessions.length>0);
  const pendingOvernight=scheduled.filter(match=>match.carryOver);
  const matches=pendingOvernight.length>0?pendingOvernight:scheduled;
  const roundMatches=(filter:(id:string)=>boolean)=>championship.fixtures.flatMap(match=>{
    if(!filter(match.id)||!match.result)return [];
    const names:Names=[match.players[0].name,match.players[1].name];
    return [{id:match.id,names,score:match.result.score,frames:framesForFixture(match.id,names,match.result.score)}];
  });
  const rounds:ArchiveRound[]=[
    {id:"final",label:"فینال",matches:roundMatches(id=>id==="uk26-final")},
    {id:"semis",label:"نیمه‌نهایی",matches:roundMatches(id=>id.startsWith("uk26-semi-"))},
    ...historicalRounds,
  ];
  return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
    {lastRefreshAt>now&&<TournamentFrameRefresh until={lastRefreshAt}/>}
    <header className="mb-3">
      <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-base font-black"><Trophy size={18} aria-hidden="true" className="text-[var(--green)]"/> {matches.length>0?"مسابقات امروز":championship.title}</h2>
      {matches.length>0&&<p className="mt-1 text-xs leading-6 text-[var(--muted)]">{championship.title} · {dateFormatter.format(now)} · ساعت تهران</p>}
    </header>
    {matches.length>0&&<ul className="mb-3 space-y-2">{matches.map(match=>{
      const started=match.sessions.some(session=>new Date(session.at).getTime()<=now);
      const names:Names=[match.players[0].name,match.players[1].name];
      const frames=match.result?framesForFixture(match.id,names,match.result.score):undefined;
      const synced=records.get(match.id);
      const backup=match.id==="uk26-semi-2"&&!match.result&&now>=Date.parse(semiTwoCheckpoint.checkedAt)&&now-Date.parse(semiTwoCheckpoint.checkedAt)<45*60*1000?semiTwoCheckpoint:undefined;
      const backupTotal=backup?((backup as {score?:Score}).score?.reduce((a,b)=>a+b,0)??backup.points.length):0;
      const syncedTotal=synced?synced.framesWon[0]+synced.framesWon[1]:0;
      const useSynced=Boolean(synced&&syncedTotal>0&&syncedTotal>=backupTotal);
      const syncedFrames=synced?.frames.slice(0,synced.frames.findIndex((row,index)=>row.number!==index+1)<0?synced.frames.length:synced.frames.findIndex((row,index)=>row.number!==index+1))??[];
      const useSyncedFrames=syncedFrames.length>=(backup?.points.length??0);
      const checkpoint: {checkedAt:string;score?:Score;points:readonly FramePoints[];breaks:readonly (readonly number[])[]}|undefined=useSynced&&synced?{
        checkedAt:synced.observedAt,score:synced.framesWon,points:useSyncedFrames?syncedFrames.map(row=>row.points):backup?.points??[],breaks:useSyncedFrames?syncedFrames.map(row=>row.breaks??[]):backup?.breaks??[],
      }:backup;
      const syncedFinal=useSynced&&synced?.state==="final";
      const recordedScore=checkpoint?.score;
      const checkpointScore:Score|undefined=checkpoint?(recordedScore??[checkpoint.points.filter(([a,b])=>Number(a)>Number(b)).length,checkpoint.points.filter(([a,b])=>Number(a)<Number(b)).length]):undefined;
      const closedFrames=checkpointScore?checkpointScore[0]+checkpointScore[1]:0;
      return <li key={match.id} data-match-id={match.id} className="space-y-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs font-black text-[var(--ink)]">{match.round}</p>
          <p className="text-xs leading-5 text-[var(--muted)]">{match.result||syncedFinal?"نتیجهٔ نهایی":checkpoint?`${f(closedFrames)} فریم پایان‌یافته · بررسی ${timeFormatter.format(new Date(checkpoint.checkedAt))}`:match.carryOver?"از شب گذشته · نتیجهٔ نهایی در انتظار تأیید":started?"نتیجه هنوز ثبت نشده":"برنامه‌ریزی‌شده"}</p>
        </div>
        <MatchLine names={names} short={[match.players[0].initials,match.players[1].initials]} score={match.result?.score??checkpointScore} provisional={Boolean(checkpoint)&&!syncedFinal}/>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-6 text-[var(--muted)]">
          {match.sessions.map(session=><span key={session.at} className="inline-flex items-baseline gap-1">{session.label&&<span>{session.label}:</span>}<time dateTime={session.at} title={dateFormatter.format(new Date(session.at))}><bdi>{timeFormatter.format(new Date(session.at))}</bdi></time></span>)}
        </div>
        {match.result&&<details className="border-t border-[var(--edge)] pt-1">
          <summary className="min-h-8 cursor-pointer text-xs font-bold leading-7 text-[var(--green)]">ریز امتیاز فریم‌ها</summary>
          <FrameTable names={names} frames={frames}/>
        </details>}
        {checkpoint&&<details className="border-t border-[var(--edge)] pt-1">
          <summary className="min-h-8 cursor-pointer text-xs font-bold leading-7 text-[var(--green)]">{syncedFinal?"ریز امتیاز فریم‌ها":"امتیاز فریم‌های پایان‌یافته"}</summary>
          <FrameTable names={names} frames={checkpoint.points}/>
          {closedFrames>checkpoint.points.length&&<p className="mt-2 text-xs text-[var(--muted)]">نتیجهٔ فریم {f(closedFrames)} ثبت شده؛ ریز امتیاز هنوز منتشر نشده.</p>}
          <ul className="mt-2 space-y-1 text-xs text-[var(--muted)]">{checkpoint.breaks.map((values,i)=>values.length>0?<li key={i}>بریک ثبت‌شده فریم {f(i+1)}: {values.map(f).join("، ")}</li>:null)}</ul>
        </details>}
      </li>;
    })}</ul>}
    <details data-uk-archive="2026" className="group/archive rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-black focus-visible:outline-2 focus-visible:outline-[var(--green)] [&::-webkit-details-marker]:hidden">آرشیو نتایج UK ۲۰۲۶<ChevronDown size={16} aria-hidden="true" className="shrink-0 text-[var(--muted)] group-open/archive:rotate-180"/></summary>
      <div className="max-h-[min(60vh,34rem)] space-y-2 overflow-y-auto border-t border-[var(--edge)] p-2" tabIndex={0} role="region" aria-label="نتایج مراحل قهرمانی UK ۲۰۲۶">
        {rounds.filter(round=>round.matches.length>0||round.id==="semis").map(round=><details key={round.id} className="group/round rounded-lg border border-[var(--edge)] bg-[var(--surface-raised)]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-2 py-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-[var(--green)] [&::-webkit-details-marker]:hidden">
            {round.label}<span className="flex shrink-0 items-center gap-2 text-[var(--muted)]">{f(round.matches.length)} بازی<ChevronDown size={14} aria-hidden="true" className="group-open/round:rotate-180"/></span>
          </summary>
          {round.matches.length>0?<ul className="border-t border-[var(--edge)]">{round.matches.map(match=><ArchivedMatch key={match.id} match={match}/>)}</ul>:<p className="border-t border-[var(--edge)] px-2 py-2 text-xs text-[var(--muted)]">نتیجهٔ نهایی هنوز ثبت نشده است.</p>}
        </details>)}
      </div>
    </details>
  </section>;
}
