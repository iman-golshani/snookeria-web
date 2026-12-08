/**
 * Select a champion only from a completed, decisive final. Qualifying draws
 * and recorded partial results cannot populate the homepage fallback.
 * @param {readonly {id:string,title:string,end:string,kind:string,rounds?:readonly {label:string,matches:readonly {names:readonly (string|null)[],score?:readonly number[],status?:string}[]}[]}[]} events
 * @param {string} today an Asia/Tehran date in YYYY-MM-DD
 * @returns {{id:string,title:string,end:string,champion:string} | undefined}
 */
export function latestFinishedTournament(events,today){
  let latest;
  for(const event of events){
    if(event.kind==="qualifying"||event.end>today||(latest&&latest.end>=event.end))continue;
    const final=event.rounds?.find(round=>round.label.trim()==="فینال");
    if(final?.matches.length!==1)continue;
    const match=final.matches[0];
    const score=match.score;
    if(match.status!=="finished"||score?.length!==2||!score.every(n=>Number.isSafeInteger(n)&&n>=0)||score[0]===score[1])continue;
    const champion=match.names[score[0]>score[1]?0:1];
    if(champion)latest={id:event.id,title:event.title,end:event.end,champion};
  }
  return latest;
}

/** @param {{title:string,end:string}} event */
export function tournamentEditionTitle(event){
  const title=event.title.replace(/\bUK\b/g,"بریتانیا");
  const year=Number(event.end.slice(0,4));
  return /[0-9۰-۹٠-٩]{4}/u.test(title)||!Number.isInteger(year)||year<1900
    ? title
    : title+" "+new Intl.NumberFormat("fa-IR",{useGrouping:false}).format(year);
}
