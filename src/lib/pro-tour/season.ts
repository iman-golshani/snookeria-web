import eventsJson from "./season-events.json";
import rawRankings from "./season-rankings.json";
import {proMatchNames,proPlayerName,proPlayers} from "./player-directory.mjs";
import {championship} from "@/components/discover/tournamentSnapshot";
import {framesForFixture,publishedFixtureBreaks,historicalRounds} from "@/components/discover/ukChampionshipArchive";

type Pair = readonly [number,number];
export type TourMatch = {
  names: readonly [string|null,string|null];
  score?: Pair;
  frames?: readonly Pair[];
  breaks?: readonly (readonly number[])[];
  at?: string;
  estimated?: boolean;
  sessions?: readonly {at:string;label?:string}[];
  number?: number;
};
export type TourRound = {label:string;matches:readonly TourMatch[]};
export type TourEvent = {id:string;title:string;start:string;end:string;kind:string;venue?:string;rounds?:readonly TourRound[]};
const calendar = eventsJson as unknown as readonly TourEvent[];
function displayRounds(rounds: readonly TourRound[]): TourRound[] {
  return rounds.map(round => ({
    ...round,
    matches: round.matches.map(match => ({...match, names:proMatchNames(match.names)})),
  }));
}
const displayCalendar = calendar.map(event =>
  event.rounds ? {...event, rounds:displayRounds(event.rounds)} : event
);
const rankings = {
  ...rawRankings,
  world: rawRankings.world.map(row => ({...row,name:proPlayerName(row.name)})),
  oneYear: rawRankings.oneYear.map(row => ({...row,name:proPlayerName(row.name)})),
};
const tehran=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"});

function ukRounds(): TourRound[] {
  const fixtures = championship.fixtures;
  const rows = fixtures.map(match=>{
    const names=[match.players[0].name,match.players[1].name] as const;
    return {
      names, at:match.sessions[0]?.at, sessions:match.sessions,
      score:match.result?.score,
      frames:match.result?framesForFixture(match.id,names,match.result.score):undefined,
      breaks:match.result?publishedFixtureBreaks(match.id):undefined,
    };
  });
  return [
    {label:"فینال",matches:rows.filter((_,i)=>fixtures[i].id==="uk26-final")},
    {label:"نیمه‌نهایی",matches:rows.filter((_,i)=>fixtures[i].id.startsWith("uk26-semi-"))},
    ...historicalRounds,
  ];
}

export function currentSeason() {
  // Raw UK names remain untouched until every frame/report lookup is complete.
  const events = displayCalendar.map(e=>e.id==="uk"?{...e,rounds:displayRounds(ukRounds())}:e);
  return {season:"2026/27",endDate:events.at(-1)?.end??"2027-05-03", events,rankings,players:proPlayers};
}
export function eventStatus(e:TourEvent,now:Date):"active"|"upcoming"|"archived" {
  const parts=Object.fromEntries(tehran.formatToParts(now).map(({type,value})=>[type,value]));
  const today=[parts.year,parts.month,parts.day].join("-");
  if(today<e.start) return "upcoming";
  if(e.id==="uk") {
    const final=championship.fixtures.find(v=>v.id==="uk26-final");
    const last=final?.sessions.at(-1);
    if(final?.result) return "archived";
    if(last&&now.getTime()<Date.parse(last.at)+8*60*60*1000&&today>=e.start)return "active";
  }
  return today<=e.end?"active":"archived";
}
