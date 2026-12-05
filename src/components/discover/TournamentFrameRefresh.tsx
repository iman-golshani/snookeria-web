"use client";

import {useEffect} from "react";
import {useRouter} from "next/navigation";

export default function TournamentFrameRefresh({until}:{until:number}){
  const router=useRouter();
  useEffect(()=>{
    let last=0;
    const refresh=()=>{
      const now=Date.now();
      if(now>=until||document.visibilityState!=="visible"||now-last<25_000)return;
      last=now;
      router.refresh();
    };
    const id=window.setInterval(refresh,45_000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      window.clearInterval(id);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[router,until]);
  return null;
}
