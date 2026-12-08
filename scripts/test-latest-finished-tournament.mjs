import test from "node:test";
import assert from "node:assert/strict";
import {latestFinishedTournament,tournamentEditionTitle} from "../src/lib/pro-tour/latest-finished-tournament.mjs";

const event=(id,end,status="finished",score=[10,6],kind="ranking",names=["جاد ترامپ","وو یی‌زه"])=>({
  id,end,kind,title:id==="uk"?"قهرمانی UK":id,rounds:[{label:"فینال",matches:[{status,score,names}]}],
});
test("homepage uses the latest actually finished decisive final",()=>{
  const latest=latestFinishedTournament([
    event("uk","2026-12-06"),event("older","2026-11-15"),
    event("pending","2026-12-08","live"),event("future","2026-12-12"),
    event("qualifier","2026-12-07","finished",[4,1],"qualifying"),
    event("missing-name","2026-12-07","finished",[4,1],"ranking",[null,"وو یی‌زه"]),
    event("tie","2026-12-08","finished",[4,4]),
  ],"2026-12-08");
  assert.equal(latest?.id,"uk");
  assert.equal(latest?.champion,"جاد ترامپ");
  assert.equal(tournamentEditionTitle(latest),"قهرمانی بریتانیا ۲۰۲۶");
});
test("resolve the champion on either side; do not identify a partial score as a winner",()=>{
  assert.equal(latestFinishedTournament([event("uk","2026-12-06","finished",[6,10])],"2026-12-08")?.champion,"وو یی‌زه");
  assert.equal(latestFinishedTournament([event("uk","2026-12-06","interval",[6,2])],"2026-12-08"),undefined);
  assert.equal(tournamentEditionTitle({title:"مسترز ۲۰۲۷",end:"2027-01-17"}),"مسترز ۲۰۲۷");
});
