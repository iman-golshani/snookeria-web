import {ArrowUpRight, Trophy} from "lucide-react";
import {championship} from "./tournamentSnapshot";

const zone="Asia/Tehran";
const dateFormatter=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:zone,weekday:"long",day:"numeric",month:"long"});
const timeFormatter=new Intl.DateTimeFormat("fa-IR",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const dayKeyFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const digits=new Intl.NumberFormat("fa-IR");

function dayKey(value:Date|number){
  const parts=Object.fromEntries(dayKeyFormatter.formatToParts(value).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join("-");
}

export default function HomeTournamentCard(){
  const now=Date.now();
  const today=dayKey(now);
  const matches=championship.fixtures.map(match=>({
    ...match,sessions:match.sessions.filter(session=>dayKey(new Date(session.at))===today),
  })).filter(match=>match.sessions.length>0);
  if(matches.length===0)return null;

  return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
    <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-base font-black"><Trophy size={18} aria-hidden="true" className="text-[var(--green)]"/> مسابقات امروز</h2>
        <p className="mt-1 text-xs leading-6 text-[var(--muted)]">{championship.title} · {dateFormatter.format(now)} · ساعت تهران</p>
      </div>
      <a href={championship.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-[var(--green)] underline-offset-2 hover:underline">برنامهٔ رسمی WST <ArrowUpRight size={13} aria-hidden="true"/></a>
    </header>
    <ul className="space-y-2">{matches.map(match=>{
      const started=match.sessions.some(session=>new Date(session.at).getTime()<=now);
      return <li key={match.id} data-match-id={match.id} className="space-y-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs font-black text-[var(--ink)]">{match.round}</p>
          <p className="text-xs leading-5 text-[var(--muted)]">{match.result?"نتیجهٔ نهایی":started?"نتیجه هنوز ثبت نشده":"برنامه‌ریزی‌شده"}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          {([0,1] as const).map(i=><div key={i} className={`min-w-0 items-center gap-1.5 ${i===0?"flex":"col-start-3 flex flex-row-reverse text-left"}`}>
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--surface)] text-[11px] font-black text-[var(--green)]">{match.players[i].initials}</span>
            <span className="min-w-0 break-words text-xs font-bold leading-6">{match.players[i].name}</span>
          </div>)}
          <bdi dir="ltr" className="col-start-2 row-start-1 whitespace-nowrap rounded-md bg-[var(--surface)] px-2 py-1 text-xs font-black tabular-nums" aria-label={match.result?"نتیجهٔ نهایی":"نتیجه ثبت نشده"}>{match.result?`${digits.format(match.result.score[0])} – ${digits.format(match.result.score[1])}`:"–"}</bdi>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-6 text-[var(--muted)]">
          {match.sessions.map(session=><span key={session.at} className="inline-flex items-baseline gap-1">{session.label&&<span>{session.label}:</span>}<time dateTime={session.at}><bdi>{timeFormatter.format(new Date(session.at))}</bdi></time></span>)}
        </div>
      </li>;
    })}</ul>
  </section>;
}
