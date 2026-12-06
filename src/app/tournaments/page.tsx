import Link from "next/link";
import {Trophy,ChevronLeft} from "lucide-react";
import {currentSeason,eventStatus} from "@/lib/pro-tour/season";
import {tourMatchPresentation} from "@/lib/pro-tour/match-status.mjs";
import {EventMatches,EventTile,SectionTitle} from "@/components/discover/ProTourUi";
import CompetitionSwitcher from "@/components/discover/CompetitionSwitcher";

export const dynamic="force-dynamic";
export default function TournamentsPage(){
  const now=new Date(), {events}=currentSeason(now.getTime());
  const active=events.filter(e=>eventStatus(e,now)==="active");
  const hasLive=active.some(e=>e.rounds?.some(r=>r.matches.some(m=>tourMatchPresentation(m,now.getTime())==="live")));
  const upcoming=events.filter(e=>eventStatus(e,now)==="upcoming");
  const past=events.filter(e=>eventStatus(e,now)==="archived").reverse();
  return <main className="app-page" dir="rtl"><div className="app-shell space-y-5">
    <h1 className="text-xl font-black">مسابقات</h1>
    <CompetitionSwitcher active="professional"/>
    <section id="professional-tour" aria-label="تور حرفه‌ای" className="scroll-mt-20 space-y-4">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 className="text-base font-black">تور حرفه‌ای اسنوکر <bdi className="text-xs text-[var(--muted)]">۲۰۲۶/۲۷</bdi></h2>
        <Link href="/tournaments/rankings" className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-soft)] px-2.5 text-xs font-bold text-[var(--accent)]"><Trophy size={16} aria-hidden="true"/>رنکینگ<ChevronLeft size={13} aria-hidden="true"/></Link>
      </div>
      <div className="space-y-2">
        <SectionTitle>{hasLive?"رویدادهای در حال برگزاری":active.length?"رویدادهای این بازه":"نزدیک‌ترین رویداد"}</SectionTitle>
        {active.length?active.map(e=><EventMatches key={e.id} event={e} compact now={now.getTime()}/>):upcoming.length?<ul><EventTile event={upcoming[0]} flag="مسابقهٔ بعدی"/></ul>:<p className="text-xs text-[var(--muted)]">در حال حاضر مسابقه‌ای در تقویم نیست.</p>}
      </div>
      <div><SectionTitle>تقویم تا پایان فصل</SectionTitle><ul className="grid gap-2 sm:grid-cols-2">{upcoming.map((e,i)=><EventTile key={e.id} event={e} flag={i===0?"مسابقهٔ بعدی":undefined}/>)}</ul></div>
      <div><SectionTitle>آرشیو نتایج فصل</SectionTitle><ul className="grid gap-2 sm:grid-cols-2">{past.map(e=><EventTile key={e.id} event={e}/>)}</ul></div>
    </section>
    <a href="/player-photos/credits.html" className="inline-flex min-h-10 items-center text-xs font-bold text-[var(--muted)] underline underline-offset-4">منبع و مجوز عکس‌ها</a>
  </div></main>;
}
