import {proPlayers} from "@/lib/pro-tour/player-directory.mjs";

// Compatibility for consumers of the old portrait record; all metadata now
// comes from the same directory as the public season API. See CREDITS.md.
export const playerPortraits: Partial<Record<string,{src:string;author:string;source:string}>> =
  Object.fromEntries(Object.values(proPlayers).flatMap(({name,portrait,photoCredit}) =>
    portrait && photoCredit
      ? [[name,{src:portrait,author:photoCredit.author,source:photoCredit.source}]]
      : []
  ));
