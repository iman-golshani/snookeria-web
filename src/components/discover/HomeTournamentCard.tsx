import {ArrowUpRight, ChevronDown, Trophy} from "lucide-react";
import type {ReactNode} from "react";
import {championship, nextTourEvents} from "./tournamentSnapshot";

const zone="Asia/Tehran";
const dateFormatter=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:zone,weekday:"long",day:"numeric",month:"long"});
const timeFormatter=new Intl.DateTimeFormat("fa-IR",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const digits=new Intl.NumberFormat("fa-IR");
const day = (value:string)=>dateFormatter.format(new Date(value));
const time = (value:string)=>timeFormatter.format(new Date(value));
const calendar = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});

function Panel({title,open,children}:{title:string;open?:boolean;children:ReactNode}){
  return <details name="home-tournament-panels" open={open} className="group rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)]">
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-[var(--green)] [&::-webkit-details-marker]:hidden">
      {title}<ChevronDown size={16} aria-hidden="true" className="shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180"/>
    </summary>
    <div className="border-t border-[var(--edge)] px-3 py-2">{children}</div>
  </details>;
}
function Players({names,score}:{names:readonly [string,string];score?:readonly [number,number]}){
  return <div dir="rtl" className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm font-bold">
    <span className="min-w-0 break-words">{names[0]}</span>
    <bdi dir="ltr" className="rounded-md bg-[var(--surface)] px-2 py-1 text-center text-xs tabular-nums">{score?digits.format(score[0])+" – "+digits.format(score[1]):"–"}</bdi>
    <span className="min-w-0 break-words text-left">{names[1]}</span>
  </div>;
}

export default function HomeTournamentCard(){
  const now=Date.now();
  const parts=Object.fromEntries(calendar.formatToParts(now).map(({type,value})=>[type,value]));
  const today=[parts.year,parts.month,parts.day].join("-");
  const events=nextTourEvents.filter(event=>event.firstDay>=today);
  // Only an explicit provider-confirmed live state can be placed in the live list.
  // This editorial snapshot contains results and published starts, not a live feed.
  const upcoming=championship.fixtures.filter(match=>match.sessions.some(session=>new Date(session.at).getTime()>=now));
  const pending=championship.fixtures.filter(match=>match.sessions.every(session=>new Date(session.at).getTime()<now));
  return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
    <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-base font-black"><Trophy size={18} aria-hidden="true" className="text-[var(--green)]"/> مسابقات حرفه‌ای</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">{championship.title} · ساعت تهران</p>
      </div>
      <a href={championship.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-[var(--green)] underline-offset-2 hover:underline">برنامه و پیگیری در WST <ArrowUpRight size={13} aria-hidden="true"/></a>
    </header>
    <p className="mb-2 text-xs leading-6 text-[var(--muted)]">برنامه و نتایج ثبت‌شده؛ بدون امتیاز زنده</p>
    <div className="space-y-2">
      <Panel title="در جریان">
        <p className="text-xs leading-6 text-[var(--muted)]">نتیجهٔ زنده فعلاً در اسنوکریا نمایش داده نمی‌شود.</p>
        {pending.length>0&&<ul className="mt-1 divide-y divide-[var(--edge)]">{pending.map(match=><li key={match.id} className="space-y-1 py-2" data-pending-match-id={match.id}><p className="text-xs text-[var(--muted)]">{match.round} · زمان برنامه گذشته؛ وضعیت در این کارت تأیید نشده است.</p><Players names={match.names}/></li>)}</ul>}
      </Panel>
      <Panel title="مسابقات آینده" open={upcoming.length+events.length>0}>
        {upcoming.length===0?<p className="text-xs leading-6 text-[var(--muted)]">برای مسابقهٔ بعدی هنوز ساعت رسمی در این کارت ثبت نشده است.</p>:<ul className="divide-y divide-[var(--edge)]">
          {upcoming.map(match=><li key={match.id} className="space-y-1 py-2 first:pt-0 last:pb-0" data-match-id={match.id}>
            <p className="text-xs font-bold text-[var(--muted)]">{match.round}</p>
            <Players names={match.names}/>
            {match.sessions.filter(session=>new Date(session.at).getTime()>=now).map(session=><p key={session.at} className="text-xs leading-6 text-[var(--muted)]">
              {session.label && <>{session.label} · </>}<time dateTime={session.at}>{day(session.at)} · <bdi>{time(session.at)}</bdi></time>
            </p>)}
          </li>)}
        </ul>}
        {events.length>0&&<div className="mt-2 border-t border-[var(--edge)] pt-2">
          <h3 className="mb-1 text-xs font-bold text-[var(--muted)]">تورنمنت‌های بعدی تقویم WST</h3>
          <ul className="divide-y divide-[var(--edge)]">{events.map(event=><li key={event.id} data-event-id={event.id} className="flex flex-wrap justify-between gap-x-3 py-1.5 text-xs leading-6">
            <span className="font-bold">{event.title}</span>
            <span className="text-[var(--muted)]"><time dateTime={event.firstDay}>{day(event.firstDay+"T12:00:00Z")}</time> تا <time dateTime={event.lastDay}>{day(event.lastDay+"T12:00:00Z")}</time></span>
          </li>)}</ul>
        </div>}
      </Panel>
      <Panel title="نتایج قبلی" open={upcoming.length+events.length===0}>
        {championship.results.length===0?<p className="text-xs leading-6 text-[var(--muted)]">نتیجهٔ نهایی ثبت نشده است.</p>:<ul className="divide-y divide-[var(--edge)]">
          {championship.results.map(match=><li key={match.id} className="space-y-1 py-2 first:pt-0 last:pb-0" data-match-id={match.id}>
            <p className="text-xs leading-6 text-[var(--muted)]">{match.round} · <time dateTime={match.at}>{day(match.at)}</time></p>
            <Players names={match.names} score={match.score}/>
          </li>)}
        </ul>}
      </Panel>
    </div>
  </section>;
}
