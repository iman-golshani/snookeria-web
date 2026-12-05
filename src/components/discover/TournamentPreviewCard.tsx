"use client";

import {useState} from "react";
import {ArrowUpRight, CircleAlert, Trophy} from "lucide-react";

type Status = "scheduled" | "live" | "final";
type Scenario = Status | "unavailable";
const labels: Record<Status,string> = {
  scheduled:"برنامه‌ریزی‌شده", live:"در جریان", final:"پایان‌یافته",
};
const next: Record<Scenario,Scenario> = {scheduled:"live",live:"final",final:"unavailable",unavailable:"scheduled"};
const controlLabels: Record<Scenario,string> = {
  scheduled:"شبیه‌سازی شروع", live:"شبیه‌سازی پایان", final:"شبیه‌سازی قطعی داده", unavailable:"بازنشانی نمونه",
};
const fixtures = [
  {id:"uk26-semi-1", start:"2026-12-05T13:00:00Z", home:"چانگ بینگ‌یو", away:"جاد ترامپ", source:"https://www.wst.tv/match-centre/6b468c59-8c63-45d6-9267-d472bc907905"},
  {id:"uk26-semi-2", start:"2026-12-05T19:00:00Z", home:"ژانگ آندا", away:"وو یی‌زه", source:"https://www.wst.tv/match-centre/35e139b1-a29f-4793-9e7d-12ab8f01d8f3"},
];
const source = "https://www.wst.tv/news/2025/september/08/fixtures/";
const zone = "Asia/Tehran";
const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {timeZone:zone, weekday:"long", day:"numeric", month:"long", year:"numeric"});
const time = new Intl.DateTimeFormat("fa-IR", {timeZone:zone, hour:"2-digit", minute:"2-digit", hourCycle:"h23"});
const digits = new Intl.NumberFormat("fa-IR");
const sampleTimes: Record<Status,string> = {
  scheduled:"2026-12-05T12:30:00Z", live:"2026-12-05T14:00:00Z", final:"2026-12-05T16:00:00Z",
};

export default function TournamentPreviewCard(){
  const [scenario,setScenario] = useState<Scenario>("scheduled");
  const unavailable = scenario === "unavailable";
  // A simulated fetch failure retains the most recent good snapshot.
  const snapshot: Status = unavailable ? "final" : scenario;
  return (
    <section aria-labelledby="tournament-preview-title" dir="rtl" className="app-card mx-3 mb-4 p-3 sm:p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Trophy aria-hidden="true" size={17} className="shrink-0 text-[var(--green)]"/>
            <h2 id="tournament-preview-title" className="text-base font-black">مسابقات | برنامه و نتایج</h2>
          </div>
          <p className="mt-1 text-xs text-[var(--muted)]">قهرمانی UK ۲۰۲۶ · نیمه‌نهایی</p>
        </div>
        <span className="rounded-full bg-[var(--surface-raised)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">نسخهٔ آزمایشی</span>
      </header>

      <p className="mb-2 mt-3 text-xs leading-6 text-[var(--muted)]">برنامه از WST؛ امتیازها و وضعیت‌ها فقط نمونهٔ ساختگی برای تست‌اند.</p>
      <div aria-live="polite">
        {unavailable && <p className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--edge)] bg-[var(--surface-raised)] p-2 text-xs leading-6"><CircleAlert aria-hidden="true" className="shrink-0 text-[var(--accent)]" size={16}/>قطع ارتباطِ آزمایشی: آخرین وضعیت ذخیره‌شده نمایش داده می‌شود.</p>}
        <ul className="space-y-2">
          {fixtures.map((fixture,i)=>{
            const starts = new Date(fixture.start);
            const status: Status = i === 0 ? snapshot : "scheduled";
            const score = status === "live" ? [2,3] : status === "final" ? [4,6] : null;
            return (
              <li key={fixture.id} data-fixture-id={fixture.id} className="rounded-xl border border-[var(--edge)] bg-[var(--surface-raised)] px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <time dateTime={fixture.start} className="text-xs leading-6 text-[var(--muted)]">{date.format(starts)} · <bdi>{time.format(starts)}</bdi> تهران</time>
                  <span className={`text-xs font-bold ${status==="live"?"text-[var(--green)]":"text-[var(--ink)]"}`}>{labels[status]}</span>
                </div>
                <div className="my-1 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm font-bold">
                  <span className="min-w-0 break-words">{fixture.home}</span>
                  <bdi className="whitespace-nowrap rounded-lg bg-[var(--surface)] px-2 py-1 tabular-nums" aria-label={score?"امتیاز نمونه":"امتیازی ثبت نشده"}>{score?`${digits.format(score[0])} : ${digits.format(score[1])}`:"–"}</bdi>
                  <span className="min-w-0 break-words text-left">{fixture.away}</span>
                </div>
                {status === "final" && <p className="text-xs leading-6 text-[var(--muted)]">برنده در سناریوی تست: {fixture.away}</p>}
                <a className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-[var(--green)] underline-offset-2 hover:underline" href={fixture.source} target="_blank" rel="noopener noreferrer">صفحهٔ رسمی مسابقه <ArrowUpRight aria-hidden="true" size={13}/></a>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs leading-6 text-[var(--muted)]">آخرین به‌روزرسانیِ نمونه: <bdi>{time.format(new Date(sampleTimes[snapshot]))}</bdi> به وقت تهران</p>
      </div>
      <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--edge)] pt-2">
        <button type="button" className="min-h-11 rounded-xl bg-[var(--surface-raised)] px-3 text-xs font-black text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--green)]" onClick={()=>setScenario(s=>next[s])}>{controlLabels[scenario]}</button>
        <a className="min-h-11 inline-flex items-center gap-1 px-2 text-xs font-bold text-[var(--green)] underline-offset-2 hover:underline" href={source} target="_blank" rel="noopener noreferrer">برنامهٔ رسمی WST <ArrowUpRight aria-hidden="true" size={13}/></a>
      </footer>
    </section>
  );
}
