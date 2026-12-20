"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import s from "./clients-directory.module.css";

type Page<T> = { rows: T[]; more: boolean };

export function useDirectory<T>(initial: Page<T>, load: (q:string, filter:string, page:number, owner?:string)=>Promise<Page<T>>, initialFilter:string, owner?:string) {
  const [results, setResults] = useState(initial);
  const [params, change] = useState({ query: "", filter: initialFilter, page: 0, revision: 0 });
  const [error, fail] = useState(false);
  const [pending, busy] = useState(false);
  const { query, filter, page, revision } = params;
  const refresh = useCallback((next: Partial<typeof params> = {}) => {
    if (next.filter !== undefined) {
      const url = new URL(location.href);
      if (next.filter) url.searchParams.set("filter", next.filter);
      else url.searchParams.delete("filter");
      window.history.replaceState(null, "", url);
    }
    busy(true);
    fail(false);
    change(prev => ({ ...prev, ...next, revision: prev.revision + 1 }));
  }, []);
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
        {Object.entries(filters).map(([key,title]) => <button key={key} type="button" aria-pressed={key === filter}
          onClick={() => refresh({filter:key,page:0})}>{title}</button>)}
      </div>
    </div>;
  }
  const pager = <div className={s.pager} role="status">
    {error ? <button onClick={()=>refresh()}>Не удалось загрузить. Повторить</button>
      : pending ? "Ищем…" : !results.rows.length ? <>Ничего не найдено.{(query || filter) && <button onClick={()=>refresh({query:"",filter:"",page:0})}>Сбросить фильтры</button>}</>
      : (page > 0 || results.more) && <>
        <button disabled={!page} onClick={()=>refresh({page:page-1})}>Назад</button>
        Страница {page+1}
        <button disabled={!results.more} onClick={()=>refresh({page:page+1})}>Далее</button>
      </>}
  </div>;
  return { rows: error || pending ? [] : results.rows, refresh, search, pager };
}
