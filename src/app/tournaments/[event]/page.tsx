import Link from "next/link";
import {notFound} from "next/navigation";
import {currentSeason,eventStatus,type TourEvent} from "@/lib/pro-tour/season";
import {tourMatchPresentation} from "@/lib/pro-tour/match-status.mjs";
import {EventMatches,day,fa} from "@/components/discover/ProTourUi";

function leagueStandings(event:TourEvent){
  const round=event.rounds?.find(r=>r.label==="مرحله گروهی");
  const players=new Map<string,{name:string;played:number;wins:number;losses:number;forFrames:number;againstFrames:number}>();
  const counted=new Set<string>();
  for(const match of round?.matches??[]){
    for(const name of match.names)if(name&&!players.has(name))players.set(name,{name,played:0,wins:0,losses:0,forFrames:0,againstFrames:0});
    const [a,b]=match.names;
    if(!a||!b||a===b||match.status!=="finished"||!match.score)continue;
    const [x,y]=match.score;
    if(!Number.isInteger(x)||!Number.isInteger(y)||Math.max(x,y)!==3||Math.min(x,y)<0||x===y)continue;
    const key=JSON.stringify([a,b].sort());
    if(counted.has(key))continue;
    counted.add(key);
    for(const [name,won,lost] of [[a,x,y],[b,y,x]] as const){
      const row=players.get(name)!;
      row.played++;
      row.wins+=Number(won>lost);
      row.losses+=Number(won<lost);
      row.forFrames+=won;
      row.againstFrames+=lost;
    }
  }
  const rows=[...players.values()].map(row=>({...row,delta:row.forFrames-row.againstFrames}));
  rows.sort((a,b)=>b.wins-a.wins||b.delta-a.delta||a.name.localeCompare(b.name,"fa"));
  let rank=0;
  const ranked=rows.map((row,i)=>{
    const prev=rows[i-1];
    if(!prev||prev.wins!==row.wins||prev.delta!==row.delta)rank=i+1;
    return {...row,rank};
  });
  return {rows:ranked,count:counted.size};
}

function LeagueGroupTable({event}:{event:TourEvent}){
  const {rows,count}=leagueStandings(event);
  if(!rows.length)return null;
  const columns=["رتبه","بازیکن","بازی","برد","باخت","فریم برد","فریم باخت","تفاضل","امتیاز"];
  return <section aria-labelledby="league-standings-title" className="rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-3 sm:p-4">
    <h2 id="league-standings-title" className="mb-1 text-base font-black">جدول رده‌بندی گروه</h2>
    <p className="mb-3 text-xs leading-6 text-[var(--muted)]">{fa(count)} بازی قطعی ثبت شده · هر برد یک امتیاز · رتبه‌های هم‌امتیاز و هم‌تفاضل مشترک‌اند.</p>
    <div role="region" aria-label="ستون‌های جدول رده‌بندی" tabIndex={0} className="overflow-x-auto rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
      <table className="w-full min-w-[27rem] whitespace-nowrap text-center text-xs tabular-nums">
        <thead className="bg-[var(--surface-raised)]"><tr>{columns.map((title,i)=><th key={title} scope="col" className={"px-2 py-2.5 "+(i===1?"text-start":"")}>{title}</th>)}</tr></thead>
        <tbody className="divide-y divide-[var(--edge)]">{rows.map(row=><tr key={row.name} className={row.name==="حسین وفایی"?"bg-[var(--accent-soft)]":undefined}>
          <td className="px-2 py-2.5">{fa(row.rank)}</td><th scope="row" className="px-2 py-2.5 text-start font-bold"><bdi>{row.name}</bdi></th>
          {[row.played,row.wins,row.losses,row.forFrames,row.againstFrames,row.delta,row.wins].map((n,i)=><td key={i} className={"px-2 py-2.5 "+(i===6?"font-black":"")}><bdi>{i===5&&n>0?"+":""}{fa(n)}</bdi></td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export const dynamic="force-dynamic";
export default async function ProEventPage({params}:{params:Promise<{event:string}>}){
  const {event:id}=await params;
  const now=new Date();
  const event=currentSeason(now.getTime()).events.find(e=>e.id===id);
  if(!event)notFound();
  const hasLive=event.rounds?.some(r=>r.matches.some(m=>tourMatchPresentation(m,now.getTime())==="live"));
  const label={active:hasLive?"در حال برگزاری":"در بازهٔ برنامه",upcoming:"آینده",archived:"آرشیو"}[eventStatus(event,now)];
  return <main dir="rtl" className="app-page"><div className="app-shell space-y-3">
    <Link href="/tournaments" className="inline-flex min-h-10 items-center text-xs font-bold text-[var(--accent)]">بازگشت به مسابقات</Link>
    <h1 className="text-xl font-black">{event.title}</h1>
    <p className="text-xs leading-6 text-[var(--muted)]">{label} · {day(event.start)} تا {day(event.end)} {event.venue?" · "+event.venue:""}</p>
    <EventMatches event={event} now={now.getTime()}/>
    {event.id==="league-1"&&<LeagueGroupTable event={event}/>}
  </div></main>;
}
