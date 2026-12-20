import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fixtureScenario, isPreviewEnvironment } from "@/lib/pro-tour/snooker-org-fixture.mjs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "پیش‌نمایش نتایج اسنوکر",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const number = new Intl.NumberFormat("fa-IR", { useGrouping: false });
const timestamp = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: "Asia/Tehran", dateStyle: "medium", timeStyle: "short",
});
const states = { scheduled: "شروع نشده", live: "در حال برگزاری", paused: "وقفه", finished: "پایان یافته" };

export default async function LiveScorePreview({
  searchParams,
}: { searchParams: Promise<{ scenario?: string | string[] }> }) {
  if (!isPreviewEnvironment(process.env.VERCEL_ENV)) notFound();
  const { scenario } = await searchParams;
  const { state, checkedAt, matches } = fixtureScenario(scenario);
  return <main className="app-page" dir="rtl"><div className="app-shell space-y-5">
    <h1 className="text-xl font-black">پیش‌نمایش نتایج زنده اسنوکر</h1>
    <p className="font-bold">دادهٔ آزمایشی است و به منبع زنده متصل نیست.</p>
    <p>قالب داده بر اساس <a href="https://www.snooker.org/" className="font-bold underline">Snooker.org</a> است. این امتیازها ساختگی‌اند.</p>
    <nav aria-label="سناریوهای آزمایشی" className="flex flex-wrap gap-3 underline">
      <Link href="?scenario=fresh" aria-current={state === "fresh" ? "page" : undefined}>نمونهٔ تازه</Link>
      <Link href="?scenario=stale" aria-current={state === "stale" ? "page" : undefined}>نمونهٔ قدیمی</Link>
      <Link href="?scenario=unavailable" aria-current={state === "unavailable" ? "page" : undefined}>داده در دسترس نیست</Link>
    </nav>
    {checkedAt !== null && <p>زمان آخرین دریافت آزمایشی (تهران): <time dateTime={new Date(checkedAt).toISOString()}>{timestamp.format(checkedAt)}</time></p>}
    {state === "stale" && <p role="status">نمایش آخرین نمونهٔ ذخیره‌شده؛ نتیجه زنده نیست.</p>}
    {state === "unavailable" && <p role="status">دادهٔ آزمایشی در دسترس نیست. نتیجه‌ای نمایش داده نمی‌شود.</p>}
    {matches.map(match => <article key={match.key} className="space-y-2 rounded-xl border p-4">
      <h2 className="font-bold">مسابقهٔ نمونه</h2>
      {state === "fresh" && <p>{states[match.status as keyof typeof states]} (آزمایشی)</p>}
      <p className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
        <span>بازیکن نمونهٔ ۱</span><bdi>{match.score1 === null ? "—" : number.format(match.score1)}</bdi>
        <span>بازیکن نمونهٔ ۲</span><bdi>{match.score2 === null ? "—" : number.format(match.score2)}</bdi>
      </p>
      <p>جزئیات فریم‌ها در دسترس نیست.</p>
    </article>)}
    <Link href="/tournaments" className="underline">نتایج فعلی اسنوکریا</Link>
  </div></main>;
}
