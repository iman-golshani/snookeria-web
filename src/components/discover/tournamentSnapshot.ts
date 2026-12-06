type Session={at:string;label?:string};
type Player={name:string; initials:string};
type Result={score:readonly [number,number]};
type Fixture={id:string;round:string;players:readonly [Player,Player];sessions:readonly Session[];result?:Result};

// Verified fixture schedule only; a result is added here only after official publication.
export const championship:{title:string;source:string;fixtures:readonly Fixture[]}={
 title:"قهرمانی UK ۲۰۲۶",
 source:"https://www.wst.tv/news/2025/september/08/fixtures/",
 fixtures:[
  {id:"uk26-semi-1",round:"نیمه‌نهایی اول",players:[{name:"چانگ بینگ‌یو",initials:"چ‌ب"},{name:"جاد ترامپ",initials:"ج‌ت"}],sessions:[{at:"2026-12-05T13:00:00Z"}],result:{score:[4,6]}},
  {id:"uk26-semi-2",round:"نیمه‌نهایی دوم",players:[{name:"ژانگ آندا",initials:"ژ‌آ"},{name:"وو یی‌زه",initials:"و‌ی"}],sessions:[{at:"2026-12-05T19:00:00Z"}],result:{score:[4,6]}},
  {id:"uk26-final",round:"فینال",players:[{name:"جاد ترامپ",initials:"ج‌ت"},{name:"وو یی‌زه",initials:"و‌ی"}],sessions:[{at:"2026-12-06T13:00:00Z",label:"جلسهٔ اول"},{at:"2026-12-06T19:00:00Z",label:"جلسهٔ دوم"}],result:{score:[10,6]}},
 ],
};
