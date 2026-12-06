import Link from "next/link";
import Image from "next/image";
import {proPlayer} from "@/lib/pro-tour/player-directory.mjs";
import {currentSeason} from "@/lib/pro-tour/season";
import {day,fa} from "@/components/discover/ProTourUi";
type Row={pos:number;name:string;amount:number};
function Table({rows,label}:{rows:Row[];label:string}){
  return <table className="w-full text-start text-xs tabular-nums"><caption className="sr-only">{label}</caption>
    <thead><tr className="border-b border-[var(--edge)] text-[var(--muted)]"><th scope="col" className="p-2 text-start">رتبه</th><th scope="col" className="p-2 text-start">بازیکن</th><th scope="col" className="p-2 text-end">جایزهٔ رنکینگ (پوند)</th></tr></thead>
    <tbody>{rows.map((r,i)=>{const portrait=proPlayer(r.name)?.portrait;return <tr key={i} className="border-b border-[var(--edge)] last:border-0"><th scope="row" className="p-2 text-start">{fa(r.pos)}</th><td className="p-2"><span className="flex items-center gap-2">{portrait&&<Image src={portrait} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-full object-cover"/>}<bdi>{r.name}</bdi></span></td><td className="whitespace-nowrap p-2 text-end font-bold">{fa(r.amount)}</td></tr>})}</tbody>
  </table>;
}
export default function RankingsPage(){
  const {world,oneYear,asOf}=currentSeason().rankings;
  return <main className="app-page" dir="rtl"><div className="app-shell space-y-3">
    <Link href="/tournaments" className="inline-flex min-h-10 items-center text-xs font-bold text-[var(--accent)]">بازگشت به مسابقات</Link>
    <h1 className="text-xl font-black">رنکینگ تور حرفه‌ای</h1>
    <p className="text-xs leading-6 text-[var(--muted)]">آخرین بررسی: {day(asOf)}. مبلغ‌ها فقط جایزهٔ قابل محاسبه در رنکینگ‌اند، نه همهٔ درآمد بازیکن.</p>
    <div className="flex flex-wrap gap-2"><a href="#world-rankings" className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold">جهانی</a><a href="#season-rankings" className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold">یک‌ساله</a></div>
    <details id="world-rankings" open className="scroll-mt-20 rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-3"><summary className="min-h-10 cursor-pointer text-sm font-black">رنکینگ جهانی · دو ساله</summary><Table rows={world} label="رنکینگ جهانی"/><p className="pt-2 text-xs"><a className="text-[var(--accent)]" href="https://www.wpbsa.com/rankings/world-rankings/">فهرست رسمی WPBSA</a></p></details>
    <details id="season-rankings" open className="scroll-mt-20 rounded-2xl border border-[var(--edge)] bg-[var(--surface)] p-3"><summary className="min-h-10 cursor-pointer text-sm font-black">رنکینگ یک‌ساله · فصل ۲۰۲۶/۲۷</summary><Table rows={oneYear} label="رنکینگ یک‌ساله"/><p className="pt-2 text-xs"><a className="text-[var(--accent)]" href="https://www.wst.tv/rankings/f7e0ba0a-d476-59a4-b256-23bd422da500?showLive=false">فهرست رسمی WST</a></p></details>
  </div></main>;
}
