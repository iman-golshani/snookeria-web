import {ChevronLeft, Trophy} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {playerPortraits} from "./playerPortraits";
import {currentSeason,eventStatus} from "@/lib/pro-tour/season";
import {selectHomeTournament,tehranTourDay} from "@/lib/pro-tour/home-tournament.mjs";
import {latestFinishedTournament,tournamentEditionTitle} from "@/lib/pro-tour/latest-finished-tournament.mjs";
import {tourMatchLabels} from "@/lib/pro-tour/match-status.mjs";

const displayTime=new Intl.DateTimeFormat("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const digits=new Intl.NumberFormat("fa-IR",{useGrouping:false});
const date=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",weekday:"long",day:"numeric",month:"long"});

function Player({name}:{name:string}){
  const photo=playerPortraits[name];
  const initials=name.trim().split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]??"").join("‌");
  return <div className="flex min-w-0 flex-col items-center gap-1">
    <span aria-hidden="true" className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--surface)] text-[11px] font-black text-[var(--green)]">
      {initials}
      {photo&&<Image src={photo.src} alt="" width={36} height={36} unoptimized className="absolute inset-0 size-full object-cover"/>}
    </span>
    <span className="break-words text-center text-xs font-extrabold leading-5">{name}</span>
  </div>;
}

export default function HomeTournamentCard(){
  const now=Date.now();
  const events=currentSeason(now).events;
  const active=selectHomeTournament(events,now,(e:(typeof events)[number])=>eventStatus(e,new Date(now))==="active");
  const latest=active?undefined:latestFinishedTournament(events,tehranTourDay(now));
  const fixture=active?.fixture;
  const event=active?.event;
  const title=event?event.title:latest?"آخرین تورنمنت: "+tournamentEditionTitle(latest):"مسابقات حرفه‌ای";
  const label=fixture?.state==="scheduled"?"زمان‌بندی‌شده":fixture?.state==="interval"?"وقفهٔ بازی":
    fixture?.state==="stale"&&fixture.match.score?"آخرین نتیجهٔ ثبت‌شده":
    fixture?tourMatchLabels[fixture.state as keyof typeof tourMatchLabels]:null;
  const score=fixture&&["live","interval","stale"].includes(fixture.state)?fixture.match.score:undefined;
  const shootOut=!!event&&String(event.id).includes("shoot");
  return <section id="pro-tournaments" aria-labelledby="pro-tournaments-title" dir="rtl"
    data-tour-event={event?.id??latest?.id} data-match-state={fixture?.state}
    className="app-card mx-3 mb-4 p-3 sm:p-4">
    <Link href={event?"/tournaments/"+event.id:"/tournaments"} className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green)]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="pro-tournaments-title" className="flex items-center gap-2 text-sm font-black"><Trophy size={17} aria-hidden="true" className="shrink-0 text-[var(--green)]"/><span>{title}</span></h2>
          {latest&&<p className="mt-1 text-xs leading-6 text-[var(--muted)]">قهرمان: <strong className="text-[var(--ink)]">{latest.champion}</strong></p>}
          {event&&<p className="mt-1 text-xs leading-6 text-[var(--muted)]">{fixture?.round??"مسابقات امروز"} · {date.format(now)}</p>}
        </div>
        <span className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent)]">مسابقات<ChevronLeft size={15} aria-hidden="true"/></span>
      </div>
      {fixture&&<>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-center gap-2">
          <Player name={String(fixture.match.names[0])}/>
          <i className="h-4 bg-[var(--edge)]" aria-hidden="true"/>
          <Player name={String(fixture.match.names[1])}/>
        </div>
        <p className="mt-2 text-center text-xs leading-6 text-[var(--muted)]">
          {label}
          {fixture.session&&["scheduled","awaiting"].includes(fixture.state)&&<> · {fixture.session.estimated?"حدود ":""}<time dateTime={fixture.session.at}><bdi>{displayTime.format(fixture.session.ms)}</bdi></time> تهران</>}
          {score&&<> · {shootOut?"امتیاز ثبت‌شده":"فریم‌های کامل‌شده"}: <bdi>{digits.format(score[0])}–{digits.format(score[1])}</bdi></>}
        </p>
      </>}
    </Link>
  </section>;
}
