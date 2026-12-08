import {ChevronDown, ChevronLeft, Trophy} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {playerPortraits} from "./playerPortraits";
import {proPlayerName} from "@/lib/pro-tour/player-directory.mjs";
import {currentSeason} from "@/lib/pro-tour/season";
import {latestFinishedTournament,tournamentEditionTitle} from "@/lib/pro-tour/latest-finished-tournament.mjs";
import {championship} from "./tournamentSnapshot";
import {ukFixtureMatch} from "@/lib/pro-tour/uk-match-projection";
import {tourMatchLabels,tourMatchPresentation} from "@/lib/pro-tour/match-status.mjs";
import {framesForFixture, publishedFixtureBreaks, historicalRounds, type ArchiveMatch, type FramePoints, type ArchiveRound} from "./ukChampionshipArchive";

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
    {([0,1] as const).map(i=>{const name=proPlayerName(names[i]);const portrait=playerPortraits[name];return <div key={i} className={`row-start-1 min-w-0 items-center gap-1.5 ${i===0?"col-start-1 flex":"col-start-3 flex flex-row-reverse text-left"}`}>
      <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--surface)] text-[10px] font-black text-[var(--green)] ${compact?"size-6":"size-8"}`} aria-hidden="true">
        {short?.[i]??initials(name)}
        {portrait&&<Image src={portrait.src} alt="" width={32} height={32} unoptimized className="absolute inset-0 size-full object-cover"/>}
      </span>
      <span className="min-w-0 break-words text-xs font-bold leading-5">{name}</span>
    </div>})}
    <span dir="rtl" aria-label={score?`${provisional?"نتیجهٔ فریم‌های پایان‌یافته":"نتیجهٔ نهایی"}: ${proPlayerName(names[0])} ${f(score[0])}، ${proPlayerName(names[1])} ${f(score[1])}`:"نتیجه ثبت نشده"} className="col-start-2 row-start-1 inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[var(--surface)] px-1.5 py-1 text-xs font-black tabular-nums">
      {score?<><bdi>{f(score[0])}</bdi><span aria-hidden="true">–</span><bdi>{f(score[1])}</bdi></>:"–"}
    </span>
  </div>;
}

function FrameTable({names,frames,breaks}:{names:Names;frames?:readonly FramePoints[];breaks?:readonly (readonly number[])[]}){
  if(!frames?.length)return <p className="py-2 text-xs leading-6 text-[var(--muted)]">ریز امتیاز فریم‌های این بازی هنوز ثبت نشده است.</p>;
  return <table dir="rtl" className="w-full table-fixed border-collapse text-center text-xs tabular-nums">
    <caption className="pb-2 text-right font-bold text-[var(--ink)]">امتیاز هر فریم</caption>
    <thead className="text-[var(--muted)]"><tr className="border-b border-[var(--edge)]">
      <th scope="col" className="w-[18%] py-1.5">فریم</th>
      <th scope="col" className="break-words px-1 py-1.5 leading-5">{proPlayerName(names[0])}</th>
      <th scope="col" className="break-words px-1 py-1.5 leading-5">{proPlayerName(names[1])}</th>
      {breaks&&<th scope="col" className="w-[24%] px-1 py-1.5 leading-5">بریک ثبت‌شده</th>}
    </tr></thead>
    <tbody>{frames.map(([a,b],i)=><tr key={i} data-frame-number={i+1} className="border-b border-[var(--edge)] last:border-b-0">
      <th scope="row" className="py-1.5 text-[var(--muted)]">{f(i+1)}</th>
      <td className={a>b?"font-black text-[var(--green)]":""}>{f(a)}</td>
      <td className={b>a?"font-black text-[var(--green)]":""}>{f(b)}</td>
      {breaks&&<td className="break-words px-1 py-1.5">{breaks[i]?.length?breaks[i].map(f).join("، "):<span aria-label="گزارش نشده">—</span>}</td>}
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
      <div className="border-t border-[var(--edge)] bg-[var(--surface)] px-3 py-2"><FrameTable names={match.names} frames={match.frames} breaks={match.breaks}/></div>
    </details>
  </li>;
}

function CompetitionsLink(){
  return <Link href="/tournaments" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green)]">مسابقات<ChevronLeft size={15} aria-hidden="true"/></Link>;
}

export default function HomeTournamentCard(){
  const now=Date.now();
  const today=dayKey(now);
  const scheduled=championship.fixtures.map(match=>{
    const todaySessions=match.sessions.filter(session=>dayKey(new Date(session.at))===today);
    // Keep a pending late UK match visible across midnight for a bounded window.
    // This is a limited display window, not evidence of a live status from any feed.
    const carryOver=!match.result&&(match.id==="uk26-semi-2"||match.id==="uk26-final")&&todaySessions.length===0
      &&match.sessions.some(({at})=>{
        const start=Date.parse(at);
        return now>=start&&now-start<8*60*60*1000;
      });
    return {fixture:match, carryOver, sessions:carryOver?match.sessions:todaySessions};
  }).filter(match=>match.sessions.length>0);
  const pendingOvernight=scheduled.filter(match=>match.carryOver);
  const matches=pendingOvernight.length>0?pendingOvernight:scheduled;
  const ukFinished=championship.fixtures.some(match=>match.id==="uk26-final"&&match.result);
  if(!matches.length||ukFinished){
    const latest=latestFinishedTournament(currentSeason(now).events,today);
    return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-sm font-black"><Trophy size={17} aria-hidden="true" className="shrink-0 text-[var(--green)]"/><span>{latest?"آخرین تورنمنت: "+tournamentEditionTitle(latest):"مسابقات حرفه‌ای"}</span></h2>
          {latest&&<p className="mt-1 text-xs leading-6 text-[var(--muted)]">قهرمان: <strong className="text-[var(--ink)]">{latest.champion}</strong></p>}
        </div>
        <CompetitionsLink/>
      </div>
    </section>;
  }
  const roundMatches=(filter:(id:string)=>boolean)=>championship.fixtures.flatMap(match=>{
    if(!filter(match.id)||!match.result)return [];
    const names:Names=[match.players[0].name,match.players[1].name];
    return [{id:match.id,names,score:match.result.score,frames:framesForFixture(match.id,names,match.result.score),breaks:publishedFixtureBreaks(match.id)}];
  });
  const rounds:ArchiveRound[]=[
    {id:"final",label:"فینال",matches:roundMatches(id=>id==="uk26-final")},
    {id:"semis",label:"نیمه‌نهایی",matches:roundMatches(id=>id.startsWith("uk26-semi-"))},
    ...historicalRounds,
  ];
  return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
    <header className="mb-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-base font-black"><Trophy size={18} aria-hidden="true" className="text-[var(--green)]"/> {matches.length>0?"مسابقات امروز":championship.title}</h2>
        <CompetitionsLink/>
      </div>
      {matches.length>0&&<p className="mt-1 text-xs leading-6 text-[var(--muted)]">{championship.title} · {dateFormatter.format(now)} · ساعت تهران</p>}
    </header>
    {matches.length>0&&<ul className="mb-3 space-y-2">{matches.map(({fixture:match,sessions,carryOver})=>{
      const names:Names=[match.players[0].name,match.players[1].name];
      const data=ukFixtureMatch(match,now);
      const state=tourMatchPresentation(data,now);
      const provisional=state!=="finished";
      const score=data.score;
      const label=state==="stale"&&score?"آخرین نتیجهٔ ثبت‌شده":tourMatchLabels[state];
      const closedFrames=score?score[0]+score[1]:0;
      return <li key={match.id} data-match-id={match.id} data-match-state={state} className="space-y-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs font-black text-[var(--ink)]">{match.round}</p>
          <p className="text-xs leading-5 text-[var(--muted)]">{label}{carryOver?" · از شب گذشته":null}{data.statusUpdatedAt&&<> · بررسی <time dateTime={data.statusUpdatedAt}>{timeFormatter.format(new Date(data.statusUpdatedAt))}</time></>}</p>
        </div>
        <MatchLine names={names} short={[match.players[0].initials,match.players[1].initials]} score={score} provisional={provisional}/>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-6 text-[var(--muted)]">
          {sessions.map(session=><span key={session.at} className="inline-flex items-baseline gap-1">{session.label&&<span>{session.label}:</span>}<time dateTime={session.at} title={dateFormatter.format(new Date(session.at))}><bdi>{timeFormatter.format(new Date(session.at))}</bdi></time></span>)}
        </div>
        {(state==="finished"||closedFrames>0)&&<details open={provisional && state!=="stale" ? true : undefined} className="border-t border-[var(--edge)] pt-1">
          <summary className="min-h-8 cursor-pointer text-xs font-bold leading-7 text-[var(--green)]">{provisional?"امتیاز فریم‌های پایان‌یافته":"ریز امتیاز فریم‌ها"}</summary>
          <FrameTable names={names} frames={data.frames} breaks={data.breaks}/>
          {provisional&&data.frames?.length&&data.frames.length<closedFrames?<p className="mt-2 text-xs text-[var(--muted)]">نتیجهٔ {f(closedFrames)} فریم ثبت شده؛ ریز امتیاز همهٔ فریم‌ها هنوز منتشر نشده.</p>:null}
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
