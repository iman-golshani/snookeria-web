import Link from "next/link";
import {CalendarDays,ChevronDown,ChevronLeft,Radio,Trophy} from "lucide-react";
import {type TourEvent,type TourMatch} from "@/lib/pro-tour/season";
import {defaultTourRoundIndex,tourMatchLabels,tourMatchPresentation} from "@/lib/pro-tour/match-status.mjs";
import {playerPortraits} from "./playerPortraits";
import Image from "next/image";

const num=new Intl.NumberFormat("fa-IR");
const dayFmt=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",day:"numeric",month:"long",year:"numeric"});
const timeFmt=new Intl.DateTimeFormat("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const kind:Record<string,string>={ranking:"رنکینگ",invitational:"دعوتی",qualifying:"انتخابی"};
export const fa=(n:number)=>num.format(n);
export const day=(date:string)=>dayFmt.format(new Date(date.length===10?date+"T12:00:00Z":date));
const card="rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-3 sm:p-4";
const caption="text-xs leading-6 text-[var(--muted)]";

export function AcademyLink(){
  return <section aria-labelledby="academy-matches" className={card}>
    <h2 id="academy-matches" className="mb-2 flex scroll-mt-20 items-center gap-2 text-sm font-black"><Radio size={18} aria-hidden="true" className="text-[var(--accent)]"/>مسابقات داخلی اسنوکریا</h2>
    <Link href="/live" className="flex items-center justify-between gap-2 rounded-xl bg-[var(--accent-soft)] p-3 text-xs font-bold">
      <span>نتایج زندهٔ مسابقات آکادمی</span><ChevronLeft size={16} aria-hidden="true"/>
    </Link>
  </section>;
}

export function EventTile({event,flag}:{event:TourEvent;flag?:string}){
  return <li data-tour-event={event.id}><Link href={"/tournaments/"+event.id} className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface)] p-2.5 hover:bg-[var(--surface-raised)] focus-visible:outline-2 focus-visible:outline-[var(--green)]">
    <span className="min-w-0">
      <span className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold">{event.title} {flag&&<span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] text-[var(--accent)]">{flag}</span>}</span>
      <span className={"block "+caption}>{event.start===event.end?day(event.start):day(event.start)+" تا "+day(event.end)}{event.venue?" · "+event.venue:""}</span>
    </span>
    <span className="flex shrink-0 items-center gap-1 text-[10px] text-[var(--muted)]">{kind[event.kind]}<ChevronLeft size={15} aria-hidden="true"/></span>
  </Link></li>;
}

export function MatchRow({m,shootout=false,advances=false,now=Date.now()}:{m:TourMatch;shootout?:boolean;advances?:boolean;now?:number}){
  const state=tourMatchPresentation(m,now);
  const knownProgress=state==="live"||state==="interval"||state==="stale";
  const score=state==="finished"||knownProgress?m.score:undefined;
  const title=state==="finished"?"نتیجهٔ نهایی":knownProgress?"نتیجهٔ فریم‌های پایان‌یافته":"بدون نتیجه";
  const label=state==="stale"&&score?"آخرین نتیجهٔ ثبت‌شده":tourMatchLabels[state];
  const closedFrames=score?score[0]+score[1]:0;
  const winner=state==="finished"&&score&&score[0]!==score[1] ? m.names[score[0]>score[1]?0:1] : null;
  const line=<div className="w-full min-w-0">
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 text-xs font-bold">
      {m.names.map((name,i)=>{
        const p=name?playerPortraits[name]:undefined;
        return <span key={i} className={(i===0?"col-start-1 ":"col-start-3 flex-row-reverse text-left ")+"row-start-1 flex min-w-0 items-center gap-1.5 leading-5"}>
          {p&&<Image src={p.src} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-full object-cover"/>}
          {name?<bdi className="min-w-0 break-words">{name}</bdi>:<span className="text-[var(--muted)]">هنوز مشخص نیست</span>}
        </span>;
      })}
      <span aria-label={score?title:"بدون نتیجه"} className="col-start-2 row-start-1 inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-1 font-black tabular-nums">{score?<><bdi aria-label={m.names[0]?`${m.names[0]}: ${fa(score[0])}`:undefined}>{fa(score[0])}</bdi><span aria-hidden="true">–</span><bdi aria-label={m.names[1]?`${m.names[1]}: ${fa(score[1])}`:undefined}>{fa(score[1])}</bdi></>:"–"}</span>
    </div>
    <p className={`mt-1 flex flex-wrap items-baseline gap-1.5 ${caption}`}>
      <span className={state==="live"?"font-bold text-[var(--green)]":undefined}>{label}</span>
      {winner&&<span data-tour-winner className="font-bold text-[var(--green)]">· برنده: <bdi>{winner}</bdi>{shootout&&advances?" (صعود به دور بعد)":""}</span>}
      {knownProgress&&m.statusUpdatedAt&&<span>· بررسی <time dateTime={m.statusUpdatedAt}>{timeFmt.format(new Date(m.statusUpdatedAt))}</time></span>}
    </p>
    {!!(m.sessions?.length||m.at)&&<p className={"mt-1 "+caption}>{(m.sessions??(m.at?[{at:m.at,label:undefined}]:[])).map(({at,label})=><time key={at} dateTime={at} className="me-3 inline-block">{label?label+": ":""}{day(at)}، {timeFmt.format(new Date(at))}{m.estimated?" (حدودی)":""}</time>)}<span>به وقت تهران</span></p>}
  </div>;
  const kind=state==="finished"?"result":state;
  if(!score||(!closedFrames&&state!=="finished")) return <li data-tour-fixture={kind} className="px-2 py-2.5">{line}</li>;
  return <li data-tour-fixture={kind}><details open={knownProgress&&state!=="stale"?true:undefined} className="group/match">
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 py-2.5 [&::-webkit-details-marker]:hidden">{line}<ChevronDown size={15} aria-hidden="true" className="shrink-0 text-[var(--muted)] group-open/match:rotate-180"/></summary>
    <div className="rounded-xl bg-[var(--surface-raised)] p-2.5">
      {!m.frames?.length?<p className={caption}>{shootout?"امتیازهای روی کارت، نتیجهٔ تک‌فریم مسابقه‌اند.":"ریز امتیاز فریم‌های این بازی ثبت نشده است."}</p>:
      <table className="w-full table-fixed text-center text-xs tabular-nums"><caption className="pb-2 text-right font-bold">{knownProgress?"امتیاز فریم‌های پایان‌یافته":"ریز امتیاز فریم‌ها"}</caption><thead><tr className="border-b border-[var(--edge)]">
        <th scope="col" className="w-[16%] py-1">فریم</th><th scope="col" className="break-words px-1 py-1"><bdi>{m.names[0]}</bdi></th><th scope="col" className="break-words px-1 py-1"><bdi>{m.names[1]}</bdi></th>
        {m.breaks&&!m.breakPlayers&&<th scope="col" className="w-[23%] px-1 py-1">بریک ثبت‌شده</th>}</tr></thead>
        <tbody>{m.frames.map(([a,b],n)=><tr key={n} className="border-b border-[var(--edge)] last:border-0"><th scope="row" className="py-1.5">{fa(n+1)}</th><td className={a>b?"font-black text-[var(--green)]":""}>{fa(a)}{m.breakPlayers?.[n]?.[0].length?<small className="block font-medium text-[var(--muted)]">بریک: {m.breakPlayers[n][0].map(fa).join("، ")}</small>:null}</td><td className={b>a?"font-black text-[var(--green)]":""}>{fa(b)}{m.breakPlayers?.[n]?.[1].length?<small className="block font-medium text-[var(--muted)]">بریک: {m.breakPlayers[n][1].map(fa).join("، ")}</small>:null}</td>{m.breaks&&!m.breakPlayers&&<td>{m.breaks[n]?.length?m.breaks[n].map(fa).join("، "):"—"}</td>}</tr>)}</tbody>
      </table>}
      {knownProgress&&m.frames?.length&&m.frames.length<closedFrames?<p className={caption}>کامل شدن {fa(closedFrames)} فریم تأیید شده؛ ریز امتیاز همهٔ فریم‌ها ثبت نشده.</p>:null}
    </div>
  </details></li>;
}

export function EventMatches({event,compact=false,now=Date.now()}:{event:TourEvent;compact?:boolean;now?:number}){
  if(!event.rounds?.length)return <section className={card}><p className="text-sm font-bold">برنامهٔ بازی‌ها</p><p className={"mt-2 "+caption}>زوج‌های تأییدشده برای نمایش در دسترس نیستند.</p><ul className="mt-2"><MatchRow m={{names:[null,null]}}/></ul></section>;
  if(compact){
    const first=event.rounds[0];
    const inPlay=first.matches.filter(m=>{const state=tourMatchPresentation(m,now);return state==="live"||state==="interval";});
    const timed=first.matches.filter(m=>m.at&&m.status!=="finished"&&(!m.score||m.status==="live"||m.status==="interval")&&!inPlay.includes(m)).sort((a,b)=>Date.parse(a.at!)-Date.parse(b.at!));
    // A scheduled slot is not evidence that a game has started or finished.
    const candidates=timed.filter(m=>Date.parse(m.at!)>=now-(event.id==="shootout"?15:90)*60_000);
    const matches=event.id==="uk"?first.matches:[...inPlay,...candidates].slice(0,4);
    return <section aria-label="برنامه و نتیجه" className={card}><p className="mb-1 flex items-center gap-2 text-sm font-black"><Trophy size={17} aria-hidden="true" className="text-[var(--green)]"/>{event.title} · {first.label}</p>
      {matches.length?<ul className="divide-y divide-[var(--edge)]">{matches.map((m,i)=><MatchRow key={i} m={m} shootout={event.id==="shootout"} now={now}/>)}</ul>:<p className={caption}>زمان یا بازیکنان دور بعدی هنوز تأیید نشده‌اند.</p>}
      <Link href={"/tournaments/"+event.id} className="mt-2 inline-flex min-h-10 items-center gap-1 text-xs font-bold text-[var(--accent)]">همهٔ مسابقه‌ها و جزئیات<ChevronLeft size={15} aria-hidden="true"/></Link>
    </section>;
  }
  const initialRound=defaultTourRoundIndex(event.rounds,now);
  return <section className="space-y-2" aria-label="جدول مسابقات">{event.rounds.map((r,i)=><details key={i} open={i===initialRound} className={card+" group/round"}>
    <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
      {r.label}<span className="flex shrink-0 items-center gap-2 text-xs text-[var(--muted)]">{fa(r.matches.length)} بازی<ChevronDown size={16} aria-hidden="true" className="group-open/round:rotate-180"/></span>
    </summary>
    <ul className="divide-y divide-[var(--edge)] border-t border-[var(--edge)]">{r.matches.map((m,n)=><MatchRow key={n} m={m} shootout={event.id==="shootout"} advances={i<(event.rounds?.length??0)-1} now={now}/>)}</ul>
  </details>)}</section>;
}
export function SectionTitle({children}:{children:string}){
  return <h2 className="mb-2 flex items-center gap-2 text-base font-black"><CalendarDays size={18} aria-hidden="true" className="text-[var(--accent)]"/>{children}</h2>;
}
