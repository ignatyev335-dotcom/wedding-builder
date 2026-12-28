"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import s from "./clients-directory.module.css";

type Page<T> = { rows: T[]; more: boolean };

// Keep only the two most recent list positions in this tab, never in URLs or local storage.
type Position = { owner?: string; href: string; query: string; filter: string; page: number; top: number; target: string };
const positions = new Map<string, Position>();

export function DirectoryReturn({ section, target }: { section: "projects" | "users"; target: string }) {
  const saved = positions.get(section);
  const href = saved?.target === target ? saved.href : "/admin/dashboard?section=" + section;
  return <Link className={s.returnLink} href={href} prefetch={false}>
    <ArrowLeft size={16} aria-hidden/>{section === "users" ? "К клиентам" : "К приглашениям"}
  </Link>;
}

export function useDirectory<T>(section: "users" | "projects", initial: Page<T>, load: (q:string, filter:string, page:number, owner?:string)=>Promise<Page<T>>, initialFilter:string, owner?:string) {
  const [saved] = useState(() => {
    const entry = positions.get(section);
    return entry && entry.owner === owner && entry.filter === initialFilter ? entry : undefined;
  });
  const restore = useRef(saved);
  const [results, setResults] = useState(initial);
  const [params, change] = useState({ query: saved?.query ?? "", filter: initialFilter, page: saved?.page ?? 0, revision: saved ? 1 : 0 });
  const [error, fail] = useState(false);
  const [pending, busy] = useState(!!saved);
  const { query, filter, page, revision } = params;
  function remember(target: string) {
    positions.set(section, { owner, href: location.pathname + location.search, query, filter, page, top: window.scrollY, target });
  }
  useEffect(() => {
    if (pending || !restore.current) return;
    window.scrollTo(0, restore.current.top);
    restore.current = undefined;
  }, [pending]);
  const refresh = useCallback((next: Partial<typeof params> = {}) => {
    if (next.filter !== undefined) {
      const url = new URL(location.href);
      if (next.filter) url.searchParams.set("filter", next.filter);
      else url.searchParams.delete("filter");
      window.history.replaceState(null, "", url);
    }
    positions.delete(section);
    busy(true);
    fail(false);
    change(prev => ({ ...prev, ...next, revision: prev.revision + 1 }));
  }, [section]);
  useEffect(() => {
    if (!revision) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const data = await load(query, filter, page, owner);
        if (stale) return;
        if (!data.rows.length && page) { refresh({page: page - 1}); return; }
        setResults(data);
      } catch {
        if (!stale) fail(true);
      }
      if (!stale) busy(false);
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [query, filter, page, revision, owner, load, refresh]);
  useEffect(() => {
    const focusSearch = () => {
      if (location.hash === "#search-projects") document.getElementById("search-projects")?.focus();
    };
    focusSearch();
    window.addEventListener("hashchange", focusSearch);
    return () => window.removeEventListener("hashchange", focusSearch);
  }, []);
  function search(label:string, placeholder:string, filters: Record<string,string>) {
    return <div className={s.tools}>
      <label className={s.search}><Search size={17} aria-hidden />
        <input id="search-projects" aria-label={label} placeholder={placeholder} type="search" value={query} maxLength={120}
          onChange={event => {
            const value = event.target.value;
            const slug = value.trim().match(/^(?:https?:\/\/(?:www\.)?parazovet\.ru)?\/wedding\/([^/?#]+)/i);
            refresh({query:slug?.[1] ?? value, page:0});
          }}/>
      </label>
      <div className={s.filters} role="group" aria-label="Фильтр">
        {Object.entries(filters).slice(0,section === "users" ? 3 : 4).map(([key,title]) => <button key={key} type="button" aria-pressed={key === filter}
          onClick={() => refresh({filter:key,page:0})}>{title}</button>)}
      </div>
      <details className={s.extra} key={filter}>
        <summary>{Object.entries(filters).slice(section === "users" ? 3 : 4).find(([key])=>key===filter)?.[1] || "Другие выборки"}</summary>
        <div className={s.filters}>{Object.entries(filters).slice(section === "users" ? 3 : 4).map(([key,title]) =>
          <button key={key} type="button" aria-pressed={key === filter} onClick={()=>refresh({filter:key,page:0})}>{title}</button>)}</div>
      </details>
    </div>;
  }
  const pager = <div className={s.pager} role="status">
    {error ? <button onClick={()=>refresh()}>Не удалось загрузить. Повторить</button>
      : pending ? "Ищем…" : !results.rows.length ? <><span>Ничего не найдено.</span>{(query || filter) && <button onClick={()=>refresh({query:"",filter:"",page:0})}>Сбросить фильтры</button>}</>
      : (page > 0 || results.more) && <>
        <button disabled={!page} onClick={()=>refresh({page:page-1})}>Назад</button>
        Страница {page+1}
        <button disabled={!results.more} onClick={()=>refresh({page:page+1})}>Далее</button>
      </>}
  </div>;
  return { rows: error || pending ? [] : results.rows, refresh, search, pager, remember };
}
