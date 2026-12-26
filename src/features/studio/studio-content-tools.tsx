"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ImagePlus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { coordinatorNumber, coordinatorTextLimit, defaultCoordinatorText } from "@/entities/wedding/coordinator";
import { dressColorLimit, type InvitationTemplateOption } from "@/entities/wedding/model";
import { checkPhotoFile, imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { registerEditorMedia } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { invitationChoices, invitationMoods, personalizeInvitation } from "./invitation-copy";
import s from "./studio.module.css";
import t from "./studio-content-tools.module.css";

type Store = ReturnType<typeof useWeddingStore.getState>;
type Suggestion = { address: string; latitude: number; longitude: number };

export function PlaceAddress({ value, change, pick }: {
  value: string; change: (text: string) => void; pick: (item: Suggestion) => void;
}) {
  const [active, setActive] = useState(false);
  const [result, setResult] = useState<{ query: string; items: Suggestion[] }>();
  const root = useRef<HTMLDivElement>(null);
  const query = value.trim();
  useEffect(() => {
    if (!active || query.length < 3) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/geocode?q=" + encodeURIComponent(query), { signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json() as { suggestions?: Suggestion[] };
        if (!controller.signal.aborted) setResult({ query, items: data.suggestions ?? [] });
      } catch { /* The address can always be entered manually. */ }
    }, 350);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [active, query]);
  const items = active && query.length >= 3 && result?.query === query ? result.items : [];
  return <div className={t.address} ref={root} onBlur={(event) => {
    if (!root.current?.contains(event.relatedTarget)) setActive(false);
  }} onKeyDown={(event) => {
    if (event.key === "Escape") { setActive(false); root.current?.querySelector("input")?.focus(); }
  }}>
    <label className={s.field}><span>Адрес</span><input name="venueAddress" maxLength={300} value={value}
      placeholder="Город, улица, дом" autoComplete="off"
      onChange={(event) => { setActive(true); change(event.target.value); }}/></label>
    {!!items.length && <ul className={t.suggestions} aria-label="Подходящие адреса">
      {items.map((item) => <li key={item.address + item.latitude + item.longitude}><button type="button" onClick={() => {
        pick(item); setResult(undefined); setActive(false);
      }}>{item.address}</button></li>)}
    </ul>}
  </div>;
}

export function Coordinates({ v }: { v: Store }) {
  return <Fold title="Координаты">
    <p className={s.caption}>Необязательно. Без координат карта использует адрес площадки.</p>
    <div className={s.split}>
      {(["Широта", "Долгота"] as const).map((label, index) => <label className={s.field} key={label}>
        <span>{label}</span><input type="number" step="any" min={index ? -180 : -90} max={index ? 180 : 90}
          value={(index ? v.mapLongitude : v.mapLatitude) ?? ""} onChange={(event) => {
            const value = event.currentTarget.value === "" ? null : event.currentTarget.valueAsNumber;
            if (value !== null && (!Number.isFinite(value) || Math.abs(value) > (index ? 180 : 90))) return;
            v.setMapCoordinates(index ? v.mapLatitude : value, index ? value : v.mapLongitude);
          }}/></label>)}
    </div>
  </Fold>;
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return <details className={t.fold}><summary>{title}<ChevronDown size={16} aria-hidden="true"/></summary>
    <div className={t.body}>{children}</div>
  </details>;
}
const palettePresets = [
  {
    title: "Шалфей и айвори",
    colors: ["#F5F0E6", "#D8D4C4", "#AEB7A1", "#74806B", "#3E4A3D"],
  },
  {
    title: "Пыльная роза",
    colors: ["#F8EDEA", "#E8CBC8", "#C99898", "#986C72", "#684B52"],
  },
  {
    title: "Шампань",
    colors: ["#FFF9ED", "#EEDFC3", "#D2B98B", "#A48659", "#66523A"],
  },
  {
    title: "Терракота",
    colors: ["#F5E5D5", "#DDB89A", "#C17C5D", "#8E513F", "#5C3931"],
  },
  {
    title: "Дымчато-синий",
    colors: ["#EEF2F3", "#CCD8DD", "#91A8B3", "#5F7783", "#344955"],
  },
  {
    title: "Сирень",
    colors: ["#F3EBF3", "#D7C6D9", "#B59CB8", "#85728C", "#54435D"],
  },
  {
    title: "Вишнёвый сад",
    colors: ["#F1E2D6", "#DAB6A7", "#B48078", "#843D4E", "#4F1F32"],
  },
  {
    title: "Чёрный и золото",
    colors: ["#F5F1E8", "#D7C6A3", "#A8894F", "#4A443B", "#171817"],
  },
] as const;

function TextChoices({ v }: { v: Store }) {
  const [catalog, setCatalog] = useState<InvitationTemplateOption[]>([]);
  const [mood, setMood] = useState("all");
  const [index, setIndex] = useState(0);
  const [replacement, setReplacement] = useState<{ before: string; after: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/catalog", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json() as { templates: InvitationTemplateOption[] };
        if (!controller.signal.aborted && Array.isArray(data.templates)) setCatalog(data.templates);
      }).catch(() => { /* The built-in library is available without the catalog. */ });
    return () => controller.abort();
  }, []);

  const choices = invitationChoices(catalog, mood);
  const candidate = choices[index];
  const text = personalizeInvitation(candidate.content, v.partnerOneName, v.partnerTwoName);
  const example = text.slice(0, 1000);
  const selected = v.invitationText === example;
  function step(direction: number) {
    setIndex(current => (current + direction + choices.length) % choices.length);
  }

  return <>
    <div className={t.readerBar}>
      <select aria-label="Настроение текста" value={mood} onChange={event => {
        setMood(event.target.value);
        setIndex(0);
      }}>
        {invitationMoods.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <button type="button" aria-label="Предыдущий текст" onClick={() => step(-1)}><ChevronLeft size={18}/></button>
      <button type="button" aria-label="Следующий текст" onClick={() => step(1)}><ChevronRight size={18}/></button>
    </div>
    <div className={t.example} aria-live="polite" aria-atomic="true">
      <div><strong>{candidate.title}</strong><small>{index + 1} из {choices.length}</small></div>
      <p data-ready-text>{example}</p>
      {text.length > example.length && <small>Показаны первые 1 000 символов. Вставится только эта часть.</small>}
    </div>
    <button type="button" className={s.add} disabled={selected} onClick={() => {
      setReplacement({ before: v.invitationText, after: example });
      v.setInvitationText(example);
    }}>
      {selected ? "Уже в приглашении" : "Вставить текст"}
    </button>
    {replacement && v.invitationText === replacement.after && <button type="button" className={s.textButton}
      onClick={() => { v.setInvitationText(replacement.before); setReplacement(undefined); }}>
      Отменить замену
    </button>}
  </>;
}

export function ReadyTexts({ v }: { v: Store }) {
  const [open, setOpen] = useState(false);
  return <details className={t.fold} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Готовые тексты<ChevronDown size={16} aria-hidden="true"/></summary>
    {open && <div className={t.body}><TextChoices v={v}/></div>}
  </details>;
}

export function Gifts({ v }: { v: Store }) {
  return <Fold title="Список подарков и ссылки">
    {v.wishlistItems.map((item, index) => <div className={t.gift} key={item.id}>
      <label className={s.field}><span>Название подарка</span><input maxLength={100} value={item.title}
        onChange={event => v.updateWishlistItem(item.id,"title",event.target.value)}/></label>
      <label className={s.field}><span>Тип подарка</span><select value={item.type}
        onChange={event => v.updateWishlistItem(item.id,"type",event.target.value)}>
        <option value="ITEM">Вещь</option><option value="EXPERIENCE">Впечатление</option>
      </select></label>
      <label className={s.field}><span>Ссылка на подарок</span><input type="url" maxLength={500}
        value={item.url} placeholder="https://…" onChange={event=>v.updateWishlistItem(item.id,"url",event.target.value)}/></label>
      <button type="button" className={s.remove} aria-label={"Удалить подарок " + (index + 1)}
        onClick={() => v.removeWishlistItem(item.id)}><Trash2 size={15}/> Удалить</button>
    </div>)}
    <button className={s.add} disabled={v.wishlistItems.length >= 8} type="button" onClick={v.addWishlistItem}>
      <Plus size={16}/> Добавить подарок
    </button>
  </Fold>;
}

export function Photos({ v, dress = false, venue = false, footer = false }: { v: Store; dress?: boolean; venue?: boolean; footer?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const single = footer ? v.footerPhoto : venue ? v.venuePhoto : v.coordinatorPhoto;
  const mono = v.currentTheme === "EDITORIAL" && v.photoComposer?.edition === "FLASH" && !v.photoComposer.colorPhotos && !dress;
  const alt = footer ? "Фото для финала" : venue ? "Фото площадки" : "Фото координатора";
  function setSingle(photo: string | null) {
    if (footer) useWeddingStore.setState({ footerPhoto: photo });
    else if (venue) v.setVenuePhoto(photo);
    else v.setCoordinatorField("coordinatorPhoto", photo);
  }
  const photos = dress ? v.dressMoodboard : single ? [single] : [];
  const label = dress ? "Загрузить примеры" : footer ? single ? "Заменить фото финала" : "Добавить фото в финал"
    : venue ? single ? "Заменить фото площадки" : "Добавить фото площадки" : "Фото координатора";
  async function upload(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length || busy) return;
    setBusy(true); setError("");
    try {
      await registerEditorMedia(v.siteId, async () => {
        files.forEach(checkPhotoFile);
        if (!dress) return [await imageToDataUrl(files[0], footer ? 1600 : 900)];
        const existing = useWeddingStore.getState().dressMoodboard;
        const available = 4 - existing.length;
        if (files.length > available) throw new Error("Сейчас можно добавить ещё " + available + " фото.");
        const remaining = 3_900_000 - existing.reduce((sum, photo) => sum + photo.length, 0);
        if (remaining < files.length * 25_000) throw new Error("Недостаточно места. Удалите один из крупных снимков.");
        const limit = Math.max(25_000, Math.floor(remaining / available));
        const prepared: string[] = [];
        for (const file of files) prepared.push(await imageToDataUrl(file, 900, limit));
        return prepared;
      }, selected => {
        if (dress) v.addDressMoodboardPhotos(selected);
        else setSingle(selected[0]);
      });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось загрузить фото."); }
    finally { setBusy(false); }
  }
  return <div className={t.body}>
    {!!photos.length && <div className={t.images}>{photos.map((photo,index) => <figure key={index} style={footer ? {aspectRatio:1.1} : undefined}>
      <Image src={photo} alt={dress ? "Пример образа " + (index + 1) : alt} fill unoptimized
        style={{filter:mono ? "grayscale(1)" : undefined,objectPosition:footer ? "50% 3%" : undefined}}/>
      <button type="button" aria-label={footer ? "Удалить фото финала" : venue ? "Удалить фото площадки" : "Удалить фото " + (index + 1)} disabled={busy}
        onClick={() => dress ? v.removeDressMoodboardPhoto(index) : setSingle(null)}><Trash2 size={16}/></button>
    </figure>)}</div>}
    {(venue || footer || photos.length < (dress ? 4 : 1)) && <label className={t.upload}><ImagePlus size={17} aria-hidden="true"/>
      <span>{busy ? "Загружаем…" : label}</span><input type="file" accept={photoMimeTypes} multiple={dress} disabled={busy}
        onChange={event => void upload(event.currentTarget)}/></label>}
    {error && <p role="alert" className={t.error}>{error}</p>}
  </div>;
}

export function DressTools({ v }: { v: Store }) {
  return <Fold title="Палитры и примеры образов">
    <div className={t.presets}>{palettePresets.map(preset => <button key={preset.title} type="button"
      aria-pressed={preset.colors.length === v.colorPalette.length && preset.colors.every((color,i)=>color === v.colorPalette[i].toUpperCase())}
      onClick={() => v.setColorPalette([...preset.colors])}>
      <span>{preset.title}</span><span className={t.dots} aria-hidden="true">
        {preset.colors.map(color=><i style={{ backgroundColor:color }} key={color}/>)}
      </span></button>)}</div>
    <div className={t.colours}>{v.colorPalette.map((color,index) => <div key={index}>
      <input type="color" aria-label={"Цвет " + (index + 1)} value={color}
        onChange={event=>v.setPaletteColor(index,event.target.value)}/>
      <button type="button" aria-label={"Удалить цвет " + (index + 1)} disabled={v.colorPalette.length <= 3}
        onClick={() => v.removePaletteColor(index)}><Trash2 size={15}/></button>
    </div>)}</div>
    {v.colorPalette.length < dressColorLimit && <button className={s.add} type="button" onClick={v.addPaletteColor}>
      <Plus size={16}/> Добавить оттенок
    </button>}
    <p className={s.caption}>До четырёх примеров образов для гостей.</p>
    <Photos v={v} dress/>
  </Fold>;
}

export function CoordinatorTools({ v }: { v: Store }) {
  const hint = useId();
  const [editing, setEditing] = useState(false);
  const number = coordinatorNumber(v.coordinatorPhone);
  const invalid = !editing && !!v.coordinatorPhone.trim() && !number;
  return <>
    <label className={s.field}><span>Имя координатора</span>
      <input value={v.coordinatorName} maxLength={160} autoComplete="off"
        onChange={event => v.setCoordinatorField("coordinatorName",event.target.value)}/>
    </label>
    <div className={s.field}>
      <label className={s.field}><span>Телефон</span>
        <input type="tel" value={v.coordinatorPhone} maxLength={80} autoComplete="off"
          placeholder="+7 999 123-45-67" aria-describedby={hint} aria-invalid={invalid}
          onFocus={() => setEditing(true)} onBlur={() => setEditing(false)}
          onChange={event => v.setCoordinatorField("coordinatorPhone",event.target.value)}/>
      </label>
      <p id={hint} className={invalid ? t.error : s.caption} role="status">
        {invalid ? "Проверьте номер с кодом страны. Пока кнопки связи скрыты."
          : "По этому номеру гости смогут связаться с координатором."}
      </p>
    </div>
    <label className={s.field}><span>Должность</span>
      <input value={v.coordinatorRole} maxLength={160} placeholder="Координатор свадьбы"
        onChange={event => v.setCoordinatorField("coordinatorRole",event.target.value)}/>
    </label>
    <label className={s.field}><span>Текст для гостей</span>
      <textarea rows={4} maxLength={coordinatorTextLimit} value={v.coordinatorText ?? ""}
        placeholder="Например, по каким вопросам можно обратиться"
        onChange={event => v.setCoordinatorField("coordinatorText",event.target.value)}/>
    </label>
    {v.coordinatorText !== defaultCoordinatorText &&
      <button type="button" className={s.textButton} onClick={() => v.setCoordinatorField("coordinatorText",defaultCoordinatorText)}>
        Вернуть стандартный текст
      </button>}
    <Photos v={v}/>
  </>;
}
