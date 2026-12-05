"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {useState as useCardState} from "react";
import {ChevronLeft,ChevronRight,Images} from "lucide-react";
import type {FeedPost} from "./DiscoverFeed";
import {cmsSupabase} from "@/lib/supabase/cms";
import StoryStrip from "@/components/stories/StoryStrip";
import HomeReels from "./HomeReels";
import TournamentPreviewCard from "./TournamentPreviewCard";
function HomeCard({post}:{post:FeedPost}){const[expanded,setExpanded]=useCardState(false),[index,setIndex]=useCardState(0);const start=useRef<number|null>(null);const cardRef=useRef<HTMLElement>(null);const media=(post.post_media??[]).slice().sort((a,b)=>a.sort_order-b.sort_order);if(post.cover_image_url){const selected=media.findIndex(m=>m.media_url===post.cover_image_url);if(selected>0){media.unshift(media.splice(selected,1)[0]);}else if(selected<0){media.unshift({id:"cover-"+post.id,media_url:post.cover_image_url,media_type:"image",alt_text:post.title,sort_order:-1});}}const caption=(post.body||post.excerpt||"").replace(/<br\s*\/?\s*>/gi,"\n").replace(/<\/p>/gi,"\n\n").replace(/<[^>]*>/g,"").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").trim();const move=(step:number)=>setIndex(i=>Math.max(0,Math.min(media.length-1,i+step)));const active=media[index];const toggle=()=>{if(expanded){const top=cardRef.current?.getBoundingClientRect().top??0;if(top<0){window.scrollTo({top:window.scrollY+top-12,behavior:"instant"})}setExpanded(false)}else setExpanded(true)};return <article ref={cardRef} className="overflow-hidden rounded-xl border border-[var(--edge)] bg-[var(--surface)] shadow-[var(--shadow)]"><div className="relative aspect-square w-full bg-[var(--surface-raised)]" onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(start.current===null)return;const delta=e.changedTouches[0].clientX-start.current;start.current=null;if(Math.abs(delta)>45)move(delta>0?1:-1)}}>{active?(active.media_type==="video"?<video src={active.media_url} controls playsInline className="h-full w-full object-cover"/>:<img src={active.media_url} alt={active.alt_text||post.title} loading="lazy" decoding="async" className="h-full w-full object-cover"/>):<div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">تصویر منتشر نشده</div>}{media.length>1&&<><span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] text-white"><Images size={13}/>{index+1}/{media.length}</span>{index>0&&<button type="button" aria-label="تصویر قبلی" onClick={()=>move(-1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white"><ChevronRight size={17}/></button>}{index<media.length-1&&<button type="button" aria-label="تصویر بعدی" onClick={()=>move(1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white"><ChevronLeft size={17}/></button>}</>}{!expanded&&<button type="button" aria-label={`نمایش متن ${post.title}`} onClick={toggle} className="absolute inset-x-[15%] bottom-0 top-[20%] cursor-pointer" />}</div>{media.length>1&&<div className="flex justify-center gap-1.5 py-2">{media.map((m,i)=><button type="button" key={m.id} aria-label={`تصویر ${i+1}`} onClick={()=>setIndex(i)} className={`h-1.5 rounded-full ${i===index?"w-4 bg-[var(--accent)]":"w-1.5 bg-[var(--edge)]"}`}/>)}</div>}{expanded&&<div className="px-4 pb-4 pt-3"><button type="button" onClick={toggle} className="w-full text-right"><h2 className="text-sm font-black leading-7 text-[var(--ink)]">{post.title}</h2><span className="mt-1 inline-block text-xs font-semibold text-[var(--accent)]">بستن متن</span>{caption&&<p className="mt-3 whitespace-pre-line text-xs leading-7 text-[var(--muted)]">{caption}</p>}</button></div>}{!expanded&&<button type="button" onClick={()=>setExpanded(true)} className="flex w-full items-center justify-between px-4 py-2.5 text-right text-xs font-semibold text-[var(--muted)]"><span className="truncate text-[var(--ink)]">{post.title}</span><span className="shrink-0 pr-3 text-[var(--accent)]">مشاهده</span></button>}</article>}
type Category={slug:string;name:string;image_url:string|null};
const SIZE=5;
export default function HomeFeed({initialPosts,showTournamentPreview=false}:{initialPosts:FeedPost[];showTournamentPreview?:boolean}){const[categories,setCategories]=useState<Category[]>([]),[selected,setSelected]=useState("snookeria"),[posts,setPosts]=useState(initialPosts),[loading,setLoading]=useState(false),[hasMore,setHasMore]=useState(initialPosts.length===SIZE),[error,setError]=useState(false);const loadingRef=useRef(false),offsetRef=useRef(initialPosts.length),endRef=useRef<HTMLDivElement>(null);
const restoredRef=useRef(false);const [view,setView]=useState<"reels"|"posts">("posts");
useEffect(()=>{
 if(sessionStorage.getItem("snookeria-home-force-top")==="1"){
  sessionStorage.removeItem("snookeria-home-force-top");
  sessionStorage.removeItem("snookeria-home-feed-state");
  if("scrollRestoration" in history)history.scrollRestoration="manual";
  window.scrollTo(0,0);
  requestAnimationFrame(()=>window.scrollTo(0,0));
  setTimeout(()=>window.scrollTo(0,0),120);
 }
},[]);
const scrollRef=useRef(0);
useEffect(()=>{const onScroll=()=>{scrollRef.current=window.scrollY};window.addEventListener("scroll",onScroll,{passive:true});return()=>window.removeEventListener("scroll",onScroll)},[]);
useEffect(()=>{
 try{
  const forceTop=new URLSearchParams(window.location.search).has("feed-refresh");
  if(forceTop){sessionStorage.removeItem("snookeria-home-feed-state");window.scrollTo(0,0);return;}
  const raw=sessionStorage.getItem("snookeria-home-feed-state");
  if(raw){
   const saved=JSON.parse(raw) as {posts:FeedPost[];selected:string;offset:number;hasMore:boolean;scrollY:number;at:number};
   if(Date.now()-saved.at<30*60*1000&&Array.isArray(saved.posts)){
    restoredRef.current=true;scrollRef.current=saved.scrollY;
    setPosts(saved.posts);setSelected(saved.selected);offsetRef.current=saved.offset;setHasMore(saved.hasMore);
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:saved.scrollY,behavior:"instant"})));
   }
  }
 }catch{}
},[]);
useEffect(()=>{
 const save=()=>{
  try{sessionStorage.setItem("snookeria-home-feed-state",JSON.stringify({posts,selected,offset:offsetRef.current,hasMore,scrollY:scrollRef.current,at:Date.now()}))}catch{}
 };
 window.addEventListener("pagehide",save);
 return()=>{save();window.removeEventListener("pagehide",save)};
},[posts,selected,hasMore]);
useEffect(()=>{void (async()=>{const [{data:cats},{data:latest}]=await Promise.all([cmsSupabase.from("post_categories").select("slug,name,image_url").eq("is_active",true),cmsSupabase.from("posts").select("published_at,post_category_links(category_slug)").eq("status","published").order("published_at",{ascending:false}).limit(1000)]);if(cats){const rank=new Map<string,number>();(latest??[]).forEach((post,i)=>{for(const link of post.post_category_links??[]){if(!rank.has(link.category_slug))rank.set(link.category_slug,i)}});setCategories([...cats].sort((a,b)=>a.slug==="snookeria"?-1:b.slug==="snookeria"?1:(rank.get(a.slug)??Number.MAX_SAFE_INTEGER)-(rank.get(b.slug)??Number.MAX_SAFE_INTEGER)||a.name.localeCompare(b.name,"fa")))}})()},[]);
async function selectCategory(slug:string){if(slug===selected)return;setSelected(slug);setLoading(true);setError(false);loadingRef.current=true;try{let query=cmsSupabase.from("posts").select("id,title,slug,excerpt,body,cover_image_url,category,post_media(id,media_url,media_type,alt_text,sort_order),post_category_links!inner(category_slug)").eq("status","published");if(slug!=="snookeria")query=query.eq("post_category_links.category_slug",slug);let {data,error:e}=await query.order("published_at",{ascending:false}).order("id",{ascending:false}).range(0,SIZE-1);if(e){let fallback=cmsSupabase.from("posts").select("id,title,slug,excerpt,body,cover_image_url,category").eq("status","published");if(slug!=="snookeria")fallback=fallback.eq("category",slug);const f=await fallback.order("published_at",{ascending:false}).order("id",{ascending:false}).range(0,SIZE-1);data=f.data as typeof data;e=f.error}if(e)throw e;setPosts((data??[]) as FeedPost[]);offsetRef.current=(data??[]).length;setHasMore((data??[]).length===SIZE)}catch{setError(true)}finally{loadingRef.current=false;setLoading(false)}}
const loadMore=useCallback(async()=>{if(loadingRef.current||!hasMore)return;loadingRef.current=true;setLoading(true);setError(false);try{const from=offsetRef.current;let query=cmsSupabase.from("posts").select("id,title,slug,excerpt,body,cover_image_url,category,post_media(id,media_url,media_type,alt_text,sort_order)").eq("status","published");if(selected!=="snookeria")query=query.eq("post_category_links.category_slug",selected);let {data,error:queryError}=await query.order("published_at",{ascending:false}).order("id",{ascending:false}).range(from,from+SIZE-1);if(queryError){let fallbackQuery=cmsSupabase.from("posts").select("id,title,slug,excerpt,body,cover_image_url,category").eq("status","published");if(selected!=="snookeria")fallbackQuery=fallbackQuery.eq("category",selected);const fallback=await fallbackQuery.order("published_at",{ascending:false}).order("id",{ascending:false}).range(from,from+SIZE-1);data=fallback.data as typeof data;queryError=fallback.error}if(queryError)throw queryError;const batch=(data??[]) as FeedPost[];offsetRef.current+=batch.length;setPosts(prev=>{const known=new Set(prev.map(p=>p.id));return [...prev,...batch.filter(p=>!known.has(p.id))]});setHasMore(batch.length===SIZE)}catch{setError(true)}finally{loadingRef.current=false;setLoading(false)}},[hasMore,selected]);
useEffect(()=>{const el=endRef.current;if(!el||!hasMore)return;const observer=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting)void loadMore()},{rootMargin:"400px"});observer.observe(el);return()=>observer.disconnect()},[loadMore,hasMore]);
return <><StoryStrip/>{showTournamentPreview&&<TournamentPreviewCard/>}<div className="mx-auto mb-3 flex w-full max-w-[600px] gap-2 px-3">
 <button type="button" onClick={()=>setView("posts")} className={`flex-1 rounded-xl px-4 py-3 text-sm font-black ${view==="posts"?"bg-[#0e8c5b] text-white":"bg-[var(--surface-raised)] text-[var(--ink)]"}`}>پست‌ها</button>
 <button type="button" onClick={()=>setView("reels")} className={`flex-1 rounded-xl px-4 py-3 text-sm font-black ${view==="reels"?"bg-[#0e8c5b] text-white":"bg-[var(--surface-raised)] text-[var(--ink)]"}`}>ریلز</button></div>
 {view==="reels"?<div className="mx-auto w-full max-w-[600px] px-2"><HomeReels/></div>:<><div className="mx-auto w-full max-w-[600px] space-y-3">{posts.map(post=><HomeCard key={post.id} post={post}/>)}</div>{posts.length===0&&<p className="py-16 text-center text-sm text-[var(--muted)]">هنوز مطلبی منتشر نشده است.</p>}<div ref={endRef} className="min-h-8 text-center text-xs text-[var(--muted)]">{loading?"در حال بارگذاری...":error?<button onClick={()=>void loadMore()} className="py-4 text-[var(--accent)]">تلاش دوباره</button>:null}</div></>}</>}
