type Session = {at:string;label?:string};
type Fixture = {id:string;round:string;names:readonly [string,string];sessions:Session[]};
type Result = {id:string;round:string;at:string;names:readonly [string,string];score:readonly [number,number]};

// Manually verified snapshot, not an automated WST feed.
// WST fixtures linked below; QFs verified via official WST reports and result cross-checks.
export const championship: {title:string;source:string;fixtures:Fixture[];results:Result[]} = {
  title:"قهرمانی UK ۲۰۲۶",
  source:"https://www.wst.tv/news/2025/september/08/fixtures/",
  fixtures:[
    {id:"uk26-semi-1",round:"نیمه‌نهایی",names:["چانگ بینگ‌یو","جاد ترامپ"],sessions:[{at:"2026-12-05T13:00:00Z"}]},
    {id:"uk26-semi-2",round:"نیمه‌نهایی",names:["ژانگ آندا","وو یی‌زه"],sessions:[{at:"2026-12-05T19:00:00Z"}]},
    {id:"uk26-final",round:"فینال",names:["برندهٔ نیمه‌نهایی اول","برندهٔ نیمه‌نهایی دوم"],sessions:[{at:"2026-12-06T13:00:00Z",label:"جلسهٔ اول"},{at:"2026-12-06T19:00:00Z",label:"جلسهٔ دوم"}]},
  ],
  results:[
    {id:"uk26-quarter-4",round:"یک‌چهارم نهایی",names:["ژانگ آندا","مارک آلن"],at:"2026-12-04T19:00:00Z",score:[6,4]},
    {id:"uk26-quarter-3",round:"یک‌چهارم نهایی",names:["وو یی‌زه","شان مورفی"],at:"2026-12-04T19:00:00Z",score:[6,2]},
    {id:"uk26-quarter-2",round:"یک‌چهارم نهایی",names:["جاد ترامپ","رانی اُ‌سالیوان"],at:"2026-12-04T13:00:00Z",score:[6,4]},
    {id:"uk26-quarter-1",round:"یک‌چهارم نهایی",names:["چانگ بینگ‌یو","مارک ویلیامز"],at:"2026-12-04T13:00:00Z",score:[6,0]},
  ],
};

export const nextTourEvents = [
  {id:"wst26-shoot-out",title:"شوت‌اوت",firstDay:"2026-12-09",lastDay:"2026-12-12"},
  {id:"wst26-scottish-open",title:"اوپن اسکاتلند",firstDay:"2026-12-14",lastDay:"2026-12-20"},
] as const;
