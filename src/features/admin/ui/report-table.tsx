"use client";

import {useState} from "react";
import {downloadTable} from "./download-table";
import s from "./workspace.module.css";

type Row={cells:(string|number)[];links?:{title:string;href:string}[]};

export function ReportTable({title,columns,rows}:{title:string;columns:string[];rows:Row[]}){
  const [term,search]=useState("");
  const [sort,order]=useState({key:-1,dir:1});
  const visible=rows.filter(row=>row.cells.join(" ").toLowerCase().includes(term.trim().toLowerCase()));
  if(sort.key>=0)visible.sort((a,b)=>String(a.cells[sort.key]).localeCompare(String(b.cells[sort.key]),"ru",{numeric:true})*sort.dir);
  const links=rows.some(row=>row.links?.length);
  return <section className={s.paper} aria-label={title}>
    <header className={s.sheetHead}><h2>{title} · {visible.length}</h2>
      <input type="search" aria-label={"Искать · "+title} value={term} placeholder="Поиск по таблице" onChange={event=>search(event.target.value)}/>
      <button className={s.editorLink} disabled={!visible.length} onClick={()=>downloadTable(title,[columns,...visible.map(row=>row.cells)])}>Скачать CSV</button>
    </header>
    {visible.length ? <div className={s.tableScroll} tabIndex={0}><table>
      <thead><tr>{columns.map((col,i)=><th key={col} aria-sort={sort.key!==i?"none":sort.dir===1?"ascending":"descending"}>
        <button onClick={()=>order({key:i,dir:sort.key===i?-sort.dir:1})}>{col} {sort.key===i?sort.dir===1?"↑":"↓":"↕"}</button></th>)}
        {links && <th>Действия</th>}</tr></thead>
      <tbody>{visible.map((row,i)=><tr key={i}>
        {row.cells.map((v,j)=><td key={j} data-label={columns[j]}>{v}</td>)}
        {links && <td data-label="Действия">{row.links?.map(link=><a key={link.href} href={link.href} target={link.href.startsWith("/admin")?undefined:"_blank"} rel="noreferrer">{link.title}</a>)}</td>}
      </tr>)}</tbody>
    </table></div>:<p>{term?"Совпадений нет.":"Пока нет данных."}</p>}
  </section>;
}
