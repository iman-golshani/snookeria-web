import {currentSeason} from "@/lib/pro-tour/season";

// Read-only public facts displayed in Snookeria's web and academy app. No provider keys or raw feeds.
export const dynamic="force-dynamic";
export function GET(){
  return Response.json(currentSeason(),{headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"public, max-age=15, s-maxage=30"}});
}
