import checkpoints from "./verified-match-checkpoints.json";
import {verifiedUkFinalProgress} from "./match-status.mjs";
import {type TourMatch} from "./season";
import {type championship} from "@/components/discover/tournamentSnapshot";
import {framesForFixture,publishedFixtureBreaks} from "@/components/discover/ukChampionshipArchive";

type Fixture = (typeof championship.fixtures)[number];

/** Verified end-of-game results always take precedence over a temporary observation. */
export function ukFixtureMatch(fixture:Fixture, now:number, snapshot:unknown=checkpoints.ukFinal):TourMatch {
  const names=[fixture.players[0].name,fixture.players[1].name] as const;
  const match={names,at:fixture.sessions[0]?.at,sessions:fixture.sessions};
  if(fixture.result) return {
    ...match,
    status:"finished",
    score:fixture.result.score,
    frames:framesForFixture(fixture.id,names,fixture.result.score),
    breaks:publishedFixtureBreaks(fixture.id),
  };
  if(fixture.id==="uk26-final") {
    const verified=verifiedUkFinalProgress(snapshot,now);
    if(verified) return {...match,...verified};
  }
  return {...match,status:"scheduled"};
}
