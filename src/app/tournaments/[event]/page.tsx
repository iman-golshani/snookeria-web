import Link from "next/link";
import {notFound} from "next/navigation";
import {currentSeason,eventStatus} from "@/lib/pro-tour/season";
import {tourMatchPresentation} from "@/lib/pro-tour/match-status.mjs";
import {EventMatches,day} from "@/components/discover/ProTourUi";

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
  </div></main>;
}
