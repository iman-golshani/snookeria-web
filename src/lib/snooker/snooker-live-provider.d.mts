type Fixture = {
  siteId:"uk26-semi-2"|"uk26-final";
  round:"semi_final"|"final";
  opensAt:number;
  closesAt:number;
  eventId:string;
  matchId:string;
  playerIds:[string,string];
};
type Snapshot = {id:string;status:"scheduled"|"in_play"|"finished";observedAt:number|null;receivedAt:number;score:[number,number]|null;frames:{number:number;points:[number,number];breaks?:number[];breaksByPlayer?:[number[],number[]]}[]};
type Slot = {utcDay:string;now:number;fixtureId:string;minGapMs:number;dailyBudget:number};
type Store = {
  read(id:string):Promise<Snapshot|null>;
  reserve(slot:Slot):Promise<boolean>;
  pauseUntil(ms:number):Promise<void>;
  writeIfNewer(id:string,snapshot:Snapshot):Promise<boolean>;
};
export function syncFixture(fixture:Fixture,options:{store:Store;fetcher?:typeof fetch;now?:()=>number}):Promise<{outcome:string}>;
