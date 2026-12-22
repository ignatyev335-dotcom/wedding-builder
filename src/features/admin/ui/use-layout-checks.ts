import { useEffect, useState, type RefObject } from "react";
import { inspectLayout, type LayoutIssue } from "./layout-checks";

export function useLayoutChecks(host:RefObject<HTMLElement|null>) {
  const [issues,setIssues]=useState<LayoutIssue[]>([]);
  useEffect(()=>{
    const boards=host.current!.querySelector<HTMLElement>("[data-twin]")!;
    let timer:number;
    function schedule() {
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>{
        const next=inspectLayout(boards);
        setIssues(prev=>JSON.stringify(prev)===JSON.stringify(next) ? prev : next);
      },180);
    }
    const observer=new MutationObserver(schedule);
    observer.observe(boards,{subtree:true,childList:true,characterData:true,attributes:true,
      attributeFilter:["style","data-pin","data-phone","data-desktop","open","data-count"]});
    const resize=new ResizeObserver(schedule);
    resize.observe(boards);
    document.fonts.addEventListener("loadingdone",schedule);
    boards.addEventListener("load",schedule,true);
    schedule();
    return ()=>{
      window.clearTimeout(timer);
      document.fonts.removeEventListener("loadingdone",schedule);
      boards.removeEventListener("load",schedule,true);
      observer.disconnect();
      resize.disconnect();
    };
  },[host]);
  return issues;
}
