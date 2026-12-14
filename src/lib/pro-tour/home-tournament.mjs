import {tourMatchPresentation} from "./match-status.mjs";

const tehran=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"});
export function tehranTourDay(value){
  const parts=Object.fromEntries(tehran.formatToParts(value).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join("-");
}

function verifiedTime(value){
  if(typeof value!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(value))return NaN;
  const time=Date.parse(value);
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,19)===value.slice(0,19)?time:NaN;
}

/**
 * Confirmed play goes first. On Shoot Out's single table a short delay
 * must not make a later advertised slot jump past the pending fixture.
 * A passed start remains awaiting, never a live observation.
 */
export function selectHomeTournament(events,now,isActive){
  const day=tehranTourDay(now);
  const active=events.filter(isActive).sort((a,b)=>Number(b.id==="uk")-Number(a.id==="uk"));
  for(const event of active){
    const choices=[];
    for(const round of event.rounds??[]){
      if(event.id==="uk"&&!(["فینال","final"].includes(round.label.toLowerCase())))continue;
      for(const match of round.matches??[]){
        if(match.names?.length!==2||!match.names.every(name=>typeof name==="string"&&name.trim()))continue;
        const state=tourMatchPresentation(match,now);
        if(state==="finished")continue;
        const fresh=state==="live"||state==="interval";
        const source=match.sessions?.length?match.sessions:(match.at?[{at:match.at,estimated:match.estimated}]:[]);
        const today=source.map(s=>({...s,ms:verifiedTime(s.at)}))
          .filter(s=>Number.isFinite(s.ms)&&tehranTourDay(s.ms)===day)
          .sort((a,b)=>a.ms-b.ms);
        if(!today.length&&!fresh)continue;
        const next=today.find(s=>s.ms>=now);
        const session=next??today.at(-1);
        choices.push({match,round:round.label,state,fresh,next:!!next,session,ms:session?.ms??now,firstMs:today[0]?.ms??now});
      }
    }
    const shootout=event.id==="shootout";
    const pending=choice=>shootout&&choice.state==="awaiting"&&now-choice.ms<=45*60_000;
    choices.sort((a,b)=>{
      // Keep Scottish Open on the earliest unfinished session. A later
      // announced start (or a result from another table) cannot close this one.
      // Within a concurrent group prefer verified play, then fixture number.
      if(event.id==="scottish")return a.firstMs-b.firstMs||
        Number(b.fresh)-Number(a.fresh)||
        (a.match.number??Number.MAX_SAFE_INTEGER)-(b.match.number??Number.MAX_SAFE_INTEGER);
      const priority=Number(b.fresh)-Number(a.fresh);
      if(priority)return priority;
      if(shootout&&a.fresh&&b.fresh)return a.ms-b.ms;
      const waitPriority=Number(pending(b))-Number(pending(a));
      if(waitPriority)return waitPriority;
      if(pending(a)&&pending(b))return a.ms-b.ms;
      return Number(b.next)-Number(a.next)||(a.next?a.ms-b.ms:b.ms-a.ms);
    });
    if(choices.length)return {event,fixture:choices[0]};
  }
  return active.length?{event:active[0],fixture:null}:undefined;
}
