import { ArrowUpRight, Camera, FileText, LayoutTemplate, PanelsTopLeft, Type } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import s from "./catalog.module.css";

const categories = [
  { id: "texts", label: "Тексты", Icon: FileText },
  { id: "designs", label: "Дизайны", Icon: LayoutTemplate },
] as const;

export type CatalogSection = typeof categories[number]["id"];

export function CatalogLayout({ active, onChange, children }: {
  active: CatalogSection;
  onChange: (section: CatalogSection) => void;
  children: ReactNode;
}) {
  return (
    <section className={s.root} aria-labelledby="admin-catalog-title">
      <header className={s.head}>
        <h1 id="admin-catalog-title">Каталог материалов</h1>
        <p>Готовые тексты для конструктора и дизайны, которые сейчас доступны парам.</p>
      </header>
      <div className={s.nav} role="group" aria-label="Разделы каталога">
        {categories.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={id === active} aria-controls={"catalog-" + id} onClick={() => onChange(id)}>
            <Icon size={17} aria-hidden="true"/>{label}
          </button>
        ))}
      </div>
      {children}
    </section>
  );
}

export function CatalogCollection({ id, title, description, children }: {
  id: CatalogSection;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return <section id={"catalog-" + id} className={s.panel} aria-labelledby={"catalog-title-" + id}>
    <header className={s.panelHead}>
      <h2 id={"catalog-title-" + id}>{title}</h2>
      <p>{description}</p>
    </header>
    {children}
  </section>;
}

export function CatalogDesigns({ mode }: { mode: "live" | "demo" }) {
  return <CatalogCollection id="designs" title="Дизайны приглашений"
    description="Только доступные в конструкторе. Список обновляется вместе с коллекцией шаблонов.">
    <div className={s.designs}>
      {selectableEditorialThemes.map(({ name, note, slug, code, color, background }) => {
        const isPhoto = code === "EDITORIAL";
        const Icon = isPhoto ? Camera : code === "FOLK" ? PanelsTopLeft : Type;
        return <article className={s.design} key={slug}>
          <div className={s.sample} style={{ color, backgroundColor: background }} aria-hidden="true">
            <Icon size={22} strokeWidth={1.5}/>
          </div>
          <div className={s.designName}>
            <h3>{name}</h3>
            <span className={s.badge}>{isPhoto ? "Универсальный" : "Авторский"}</span>
          </div>
          <p>{note}</p>
          {mode === "live" && <Link href={"/demo/" + slug} prefetch={false}
            aria-label={"Открыть пример: " + name} className={s.example}>
            Открыть пример <ArrowUpRight size={14} aria-hidden="true"/>
          </Link>}
        </article>;
      })}
    </div>
  </CatalogCollection>;
}
