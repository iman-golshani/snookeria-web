// Factual final results from https://www.snooker.org/res/index.asp?event=2561 (main draw, 2026).
// Frame points are reviewed case by case; do not infer missing frames or store in-progress points.
export type FramePoints = readonly [number, number];
export type FixtureScore = readonly [number, number];
export type ArchiveMatch = {id:string; names:readonly [string,string]; score:FixtureScore; frames?:readonly FramePoints[]; breaks?:readonly (readonly number[])[]};
export type ArchiveRound = {id:string; label:string; matches:readonly ArchiveMatch[]};

// Published match statistics: https://www.snookerstats.de/turnier.php?lfnr=1736
// Main draw match reports lfnr 109555–109578, verified against the event result.
// Each break belongs to a frame. An empty list means no break was reported, not zero.
const roundReports:Partial<Record<string,{points:readonly FramePoints[];breaks:readonly (readonly number[])[]}>> = {
  "qf-1":{points:[[68,38],[114,0],[68,21],[107,21],[71,29],[63,41]],breaks:[[59],[114],[],[107],[],[]]},
  "qf-3":{points:[[122,0],[36,76],[97,5],[90,16],[74,46],[0,94],[30,66],[105,18],[29,67],[98,11]],breaks:[[122],[],[97],[90],[],[94],[],[83],[],[]]},
  "qf-4":{points:[[78,41],[1,88],[128,0],[80,0],[132,0],[0,89],[76,43],[69,46]],breaks:[[],[75],[127],[80],[87],[89],[75],[57]]},
  // Trump–O'Sullivan quarterfinal: frame points from the published match timeline.
  "qf-2":{points:[[63,13],[0,125],[77,4],[71,0],[66,30],[53,55],[0,95],[85,5],[43,85],[72,48]],breaks:[[],[125],[77],[66],[],[],[95],[],[],[]]},
  "r32-1":{points:[[39,73],[87,0],[45,60],[60,20],[65,56],[115,4],[64,50],[57,48]],breaks:[[],[87],[],[],[52],[56],[],[]]},
  "r32-2":{points:[[0,104],[128,1],[58,45],[52,63],[138,0],[0,75],[62,32],[6,70],[102,11],[0,101],[75,4]],breaks:[[104],[124],[],[51],[134],[75],[62],[66],[91],[101],[75]]},
  "r32-3":{points:[[44,74],[75,39],[59,67],[23,68],[75,47],[86,43],[108,23],[56,9],[46,74],[46,61],[58,2]],breaks:[[],[],[],[63],[51],[],[101],[56],[],[55],[53]]},
  "r32-4":{points:[[8,62],[0,136],[122,4],[61,13],[72,23],[0,100],[69,40],[101,0],[69,6]],breaks:[[],[128],[84],[59],[],[84],[57],[87],[]]},
  "r32-5":{points:[[0,114],[32,59],[69,44],[133,0],[79,21],[15,67],[94,18],[81,0],[123,0]],breaks:[[114],[],[68],[127],[58],[63],[67],[81],[123]]},
  "r32-6":{points:[[49,65],[0,93],[22,68],[80,4],[71,25],[127,0],[70,32],[65,23],[35,93],[48,58],[92,0]],breaks:[[],[89],[53],[80],[54],[127],[60],[],[71],[],[80]]},
  "r32-7":{points:[[0,109],[109,0],[71,26],[67,54],[0,74],[70,58],[69,40],[28,77],[30,75],[133,0]],breaks:[[92],[109],[],[],[74],[],[],[73],[74],[133]]},
  "r32-8":{points:[[113,12],[33,97],[126,0],[63,13],[74,10],[0,90],[15,73],[88,34],[34,73],[81,22]],breaks:[[113],[92],[126],[],[66],[90],[],[],[],[81]]},
  "r32-9":{points:[[75,37],[0,119],[65,63],[90,0],[24,100],[86,8],[73,0],[0,144],[71,35]],breaks:[[55],[106],[65,62],[60],[72],[86],[73],[140],[]]},
  "r32-10":{points:[[5,51],[68,36],[18,75],[80,0],[64,33],[31,72],[70,44],[138,4],[91,4]],breaks:[[50],[],[60],[75],[64],[],[58],[137],[71]]},
  "r32-11":{points:[[71,9],[73,21],[70,74],[122,0],[25,63],[60,43],[105,0],[0,103],[66,3]],breaks:[[],[73],[],[122],[],[],[64],[56],[]]},
  "r32-12":{points:[[8,77],[60,49],[63,64],[63,23],[44,71],[71,9],[73,58],[0,86],[71,4],[62,6]],breaks:[[],[],[],[],[65],[71],[58],[86],[60],[]]},
  "r32-13":{points:[[68,23],[64,76],[0,152],[87,26],[120,0],[77,46],[0,82],[62,27],[86,0]],breaks:[[55],[64],[140],[57],[68],[77],[],[],[86]]},
  "r32-14":{points:[[83,27],[74,48],[124,5],[80,3],[134,0],[66,24]],breaks:[[68],[],[93],[],[134],[]]},
  "r32-15":{points:[[49,53],[30,63],[68,20],[4,75],[47,78],[61,38],[43,71],[67,41],[74,39],[77,51],[120,0]],breaks:[[],[],[],[75],[77],[52],[],[52],[52],[77],[120]]},
  "r32-16":{points:[[54,45],[119,5],[73,26],[15,79],[100,17],[6,87],[5,72],[71,54],[2,78],[11,75],[95,1]],breaks:[[],[60],[63],[63],[51],[56],[53],[54],[78],[],[70]]},
  "r16-1":{points:[[70,24],[48,69],[75,61],[54,62],[39,66],[88,4],[140,0],[0,73],[75,1],[103,20]],breaks:[[57],[],[53],[53],[],[88],[140],[],[50],[54]]},
  "r16-2":{points:[[1,114],[137,0],[78,25],[37,67],[124,0],[79,59],[2,101],[77,15],[58,73],[81,46]],breaks:[[54],[75],[],[60],[80],[],[69],[],[],[]]},
  "r16-3":{points:[[0,99],[65,34],[69,26],[87,0],[75,5],[16,101],[76,34],[93,0]],breaks:[[98],[],[66],[87],[74],[101],[],[93]]},
  "r16-4":{points:[[71,8],[84,32],[0,74],[83,0],[0,96],[21,61],[95,49],[62,53],[129,5]],breaks:[[71],[61],[51],[82],[60],[],[79],[],[113]]},
  "r16-5":{points:[[99,9],[63,40],[121,17],[77,52],[4,75],[119,12],[87,12]],breaks:[[95],[62],[115],[],[60],[60],[55]]},
  "r16-6":{points:[[0,128],[55,65],[60,29],[77,0],[85,36],[12,68],[102,15],[0,64],[72,8],[83,23]],breaks:[[68],[],[],[70],[59],[68],[87],[56],[72],[]]},
  "r16-7":{points:[[134,0],[88,0],[30,61],[0,137],[75,0],[75,8],[70,33],[76,1]],breaks:[[110],[],[],[121],[],[],[],[76]]},
  "r16-8":{points:[[38,66],[73,4],[104,16],[0,71],[66,65],[1,133],[0,91],[64,28],[24,71],[107,1],[77,0]],breaks:[[52],[70],[61],[],[59],[133],[91],[52],[],[107],[77]]},
};

const row = (id:string, first:string, second:string, score:FixtureScore, frames?:readonly FramePoints[]):ArchiveMatch => {
  const report=roundReports[id];
  return {id,names:[first,second],score,frames:report?.points??frames,breaks:report?.breaks};
};

// Snooker.org event 2561 individual fixture frame notes (not inferred from totals).
export function publishedFixtureBreaks(id:string):readonly (readonly number[])[]|undefined{
  if(id==="uk26-semi-1")return [[62],[125],[51],[],[],[100],[],[50],[62],[]];
  if(id==="uk26-semi-2")return [[129],[],[],[],[61,55],[64],[55],[84],[],[63]];
  if(id==="uk26-final")return [[75],[64],[70],[52],[],[62,61],[],[58],[],[],[],[87],[121],[75],[54],[66,55]];
  return undefined;
}

// Source lists Judd Trump first; today/snapshot lists Chang Bingyu first.
const trumpChang:readonly FramePoints[] = [[84,19],[125,1],[43,81],[9,66],[43,96],[100,0],[19,68],[68,25],[103,8],[78,14]];
export const archiveFixtureFrames:Partial<Record<string,{names:readonly [string,string]; points:readonly FramePoints[]}>> = {
  "uk26-semi-1":{names:["جاد ترامپ","چانگ بینگ‌یو"],points:trumpChang},
  "uk26-semi-2":{names:["وو یی‌زه","ژانگ آندا"],points:[[9,130],[8,86],[66,53],[74,51],[65,61],[50,64],[72,62],[1,116],[105,0],[63,5]]},
  "uk26-final":{names:["جاد ترامپ","وو یی‌زه"],points:[[75,0],[84,46],[30,71],[86,0],[70,0],[1,123],[56,21],[77,39],[51,66],[64,38],[66,9],[42,87],[5,121],[1,75],[96,0],[67,55]]},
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
