import {ArrowUpRight, ChevronDown, Trophy} from "lucide-react";
import type {ReactNode} from "react";
import {championship} from "./tournamentSnapshot";

const zone="Asia/Tehran";
const dateFormatter=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:zone,weekday:"long",day:"numeric",month:"long"});
const timeFormatter=new Intl.DateTimeFormat("fa-IR",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const digits=new Intl.NumberFormat("fa-IR");
const day = (value:string)=>dateFormatter.format(new Date(value));
const time = (value:string)=>timeFormatter.format(new Date(value));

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
      <Panel title="مسابقات آینده" open={upcoming.length>0}>
        {upcoming.length===0?<p className="text-xs leading-6 text-[var(--muted)]">زمان مسابقهٔ بعدی هنوز در این کارت ثبت نشده است.</p>:<ul className="divide-y divide-[var(--edge)]">
          {upcoming.map(match=><li key={match.id} className="space-y-1 py-2 first:pt-0 last:pb-0" data-match-id={match.id}>
            <p className="text-xs font-bold text-[var(--muted)]">{match.round}</p>
            <Players names={match.names}/>
            {match.sessions.filter(session=>new Date(session.at).getTime()>=now).map(session=><p key={session.at} className="text-xs leading-6 text-[var(--muted)]">
              {session.label && <>{session.label} · </>}<time dateTime={session.at}>{day(session.at)} · <bdi>{time(session.at)}</bdi></time>
            </p>)}
          </li>)}
        </ul>}
      </Panel>
      <Panel title="نتایج قبلی" open={upcoming.length===0}>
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
