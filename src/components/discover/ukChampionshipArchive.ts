// Factual final results from https://www.snooker.org/res/index.asp?event=2561 (main draw, 2026).
// Frame points are reviewed case by case; do not infer missing frames or store in-progress points.
export type FramePoints = readonly [number, number];
export type FixtureScore = readonly [number, number];
export type ArchiveMatch = {id:string; names:readonly [string,string]; score:FixtureScore; frames?:readonly FramePoints[]};
export type ArchiveRound = {id:string; label:string; matches:readonly ArchiveMatch[]};

const row = (id:string, first:string, second:string, score:FixtureScore, frames?:readonly FramePoints[]):ArchiveMatch => ({id,names:[first,second],score,frames});

// Source lists Judd Trump first; today/snapshot lists Chang Bingyu first.
const trumpChang:readonly FramePoints[] = [[84,19],[125,1],[43,81],[9,66],[43,96],[100,0],[19,68],[68,25],[103,8],[78,14]];
export const archiveFixtureFrames:Partial<Record<string,{names:readonly [string,string]; points:readonly FramePoints[]}>> = {
  "uk26-semi-1":{names:["جاد ترامپ","چانگ بینگ‌یو"],points:trumpChang},
};

export function framesForFixture(id:string, names:readonly [string,string], score:FixtureScore):readonly FramePoints[]|undefined {
  const match=archiveFixtureFrames[id];
  if(!match)return undefined;
  const [a,b]=match.names;
  const points:readonly FramePoints[] =
    a===names[0]&&b===names[1]?match.points :
    a===names[1]&&b===names[0]?match.points.map(([x,y])=>[y,x] as const) : [];
  const first=points.filter(([x,y])=>x>y).length;
  const second=points.filter(([x,y])=>x<y).length;
  // Never expose partial, tied, or mis-oriented details for a completed match.
  return first===score[0]&&second===score[1]&&first+second===points.length&&points.length>0?points:undefined;
}

export const historicalRounds:readonly ArchiveRound[] = [
  {id:"quarters",label:"یک‌چهارم نهایی",matches:[
    // Reviewed against completed frame tables; final scores match Snooker.org event 2561.
    // https://es.sportsand.me/snooker/uk-championship-2026/chang-bingyu-mark-williams-154469
    row("qf-1","چانگ بینگ‌یو","مارک ویلیامز",[6,0],[[68,38],[114,0],[68,21],[107,21],[71,29],[63,41]]),
    row("qf-2","جاد ترامپ","رانی اُ‌سالیوان",[6,4]),
    // https://es.sportsand.me/snooker/uk-championship-2026/zhang-anda-mark-allen-158073
    row("qf-3","ژانگ آندا","مارک آلن",[6,4],[[122,0],[36,76],[97,5],[90,16],[74,46],[0,94],[30,66],[105,18],[29,67],[98,11]]),
    // https://es.sportsand.me/snooker/uk-championship-2026/shaun-murphy-wu-yize-157240 (source: Murphy first).
    row("qf-4","وو یی‌زه","شان مورفی",[6,2],[[78,41],[1,88],[128,0],[80,0],[132,0],[0,89],[76,43],[69,46]]),
  ]},
  {id:"last-16",label:"مرحلهٔ ۱۶ نفره",matches:[
    row("r16-1","چانگ بینگ‌یو","مارک سلبی",[6,4]),
    row("r16-2","مارک ویلیامز","کایرن ویلسون",[6,4]),
    row("r16-3","جاد ترامپ","جو اوکانر",[6,2]),
    row("r16-4","رانی اُ‌سالیوان","نیل رابرتسون",[6,3]),
    row("r16-5","ژانگ آندا","ژائو شین‌تونگ",[6,1]),
    row("r16-6","مارک آلن","جان هیگینز",[6,4]),
    row("r16-7","شان مورفی","بری هاوکینز",[6,2]),
    row("r16-8","وو یی‌زه","دینگ جونهوی",[6,5]),
  ]},
  {id:"last-32",label:"مرحلهٔ ۳۲ نفره",matches:[
    row("r32-1","مارک سلبی","متیو سلت",[6,2]),
    row("r32-2","چانگ بینگ‌یو","ژو یوئلونگ",[6,5]),
    row("r32-3","مارک ویلیامز","استیفن مگوایر",[6,5]),
    row("r32-4","کایرن ویلسون","فان ژنگ‌یی",[6,3]),
    row("r32-5","جاد ترامپ","حسین وفایی",[6,3]),
    row("r32-6","جو اوکانر","کریس ویکلین",[6,5]),
    row("r32-7","رانی اُ‌سالیوان","جک لیسوفسکی",[6,4]),
    row("r32-8","نیل رابرتسون","لیام هایفیلد",[6,4]),
    row("r32-9","ژائو شین‌تونگ","دیلن امری",[6,3]),
    row("r32-10","ژانگ آندا","شیائو گودونگ",[6,3]),
    row("r32-11","مارک آلن","یوان سی‌جون",[6,3]),
    row("r32-12","جان هیگینز","آرتمیس زیزینس",[6,4]),
    row("r32-13","شان مورفی","تپچایا اون‌نو",[6,3]),
    row("r32-14","بری هاوکینز","تام فورد",[6,0]),
    row("r32-15","دینگ جونهوی","علی کارتر",[6,5]),
    row("r32-16","وو یی‌زه","مایکل هولت",[6,5]),
  ]},
];
