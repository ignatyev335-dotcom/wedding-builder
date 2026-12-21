import { publishedLayout } from "@/features/admin/server/template-layout";
import { installMetadata } from "@/features/studio/install";
import { InstallTip } from "@/features/studio/install-tip";
import { fixedSlug, editionForSlug } from "@/invitations/registry";
import {
  ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, FolderOpen, LockKeyhole, PanelLeft, Plus, UserRound, UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/ui/logout-button";
import { parseSiteExtras } from "@/features/constructor/lib/site-extras";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme, requiresCoverPhoto, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { readPublicationState } from "@/features/wedding/server/publication";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

import shell from "./dashboard-shell.module.css";
import s from "./dashboard.module.css";
import { ProjectActions, type PublicationStage } from "./project-actions";
import { dayLabel, guestSummary } from "./summary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...installMetadata,
  title: "Личный кабинет | Пара зовёт",
  robots: { index: false, follow: false },
};

const statuses = { PUBLISHED: "Опубликовано", DRAFT: "Черновик", ARCHIVED: "Скрыто от гостей" };
const calendar = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

const filters = [
  ["all", "Все", null], ["published", "Опубликованные", "PUBLISHED"],
  ["draft", "Черновики", "DRAFT"], ["archived", "Скрытые", "ARCHIVED"],
] as const;
type Filter = (typeof filters)[number][0];
const dateSelect = { partnerOneName: true, partnerTwoName: true, weddingDate: true } as const;

async function projectsFor(userId: string) {
  return prisma.weddingSite.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true, status: true, data: { select: dateSelect } },
  });
}

async function selectedProject(userId: string, id: string) {
  return prisma.weddingSite.findFirst({
    where: { id, userId },
    select: {
      id: true, slug: true, status: true, theme: true,
      heroImageDesktop: true, heroImageMobile: true,
      data: { select: { ...dateSelect, ceremonyTime: true, venueName: true, customContent: true } },
      _count: { select: { crewTimings: true } },
      crewWorkspace: {
        select: { _count: { select: { members: { where: { revokedAt: null, expiresAt: { gt: new Date() } } } } } },
      },
      guests: {
        orderBy: [{ respondedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
        select: {
          id: true, name: true, partnerName: true, plusOneName: true,
          status: true, respondedAt: true, isCouple: true, attendanceChoice: true, hasPlusOne: true,
          foodPreference: true, partnerFoodPreference: true, alcoholPreferences: true,
          needsTransport: true, transportPreference: true,
        },
      },
    },
  });
}
type Project = NonNullable<Awaited<ReturnType<typeof selectedProject>>>;
type Entry = Awaited<ReturnType<typeof projectsFor>>[number];

function accountHref(filter: Filter, id?: string) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("state", filter);
  if (id) params.set("project", id);
  return params.size ? "/dashboard?" + params : "/dashboard";
}

function projectName(data: Entry["data"]) {
  return [data?.partnerOneName, data?.partnerTwoName].filter(Boolean).join(" и ") || "Приглашение";
}
function ProjectStatus({ status }: Pick<Entry, "status">) {
  return <span className={s.state} data-account-status={status}>{statuses[status]}</span>;
}

const drinkLabels = { WINE: "Вино", CHAMPAGNE: "Шампанское", STRONG: "Крепкое", NONE: "Без алкоголя" };

function GuestReport({ site, builder }: { site: Project; builder: string }) {
  const { stats, replies, transfer, drinks, food } = guestSummary(site.guests);
  const recent = site.guests.filter((guest) => guest.respondedAt && guest.status !== "PENDING").slice(0, 4);
  const beverages = (Object.keys(drinks) as (keyof typeof drinks)[]).filter(key => drinks[key] > 0);
  const progress = stats.invitations ? Math.round(replies * 100 / stats.invitations) : 0;
  return (
    <section className={s.report} id="guests" aria-labelledby="guest-heading">
      <div className={s.sectionHeading}>
        <div>
          <h2 id="guest-heading">Гости и ответы</h2>
          {stats.total > 0 && <p className={s.sectionMeta}>Гостей в списке: {stats.total}</p>}
        </div>
        {stats.total > 0 && <a className={s.export} href={"/api/wedding-sites/" + encodeURIComponent(site.id) + "/guests/export"}
          aria-label="Скачать CSV" title="Скачать CSV"><Download size={15} aria-hidden /> CSV</a>}
      </div>
      {stats.total > 0 ? (
        <>
          <dl className={s.totals} aria-label="Гости по числу человек">
            <div><dt>Придут</dt><dd>{stats.accepted}</dd></div>
            <div><dt>Ждём ответ</dt><dd>{stats.pending}</dd></div>
            <div><dt>Не придут</dt><dd>{stats.declined}</dd></div>
          </dl>
          <div className={s.progress}>
            <span>Ответов на приглашения: {replies} из {stats.invitations}</span>
            <strong>{progress}%</strong>
            <progress aria-label="Доля ответов" value={replies} max={stats.invitations} />
          </div>
          {stats.invitations !== stats.total && <p className={s.explainer}>
            Пары и спутники посчитаны по людям. Одно приглашение может быть на двоих.
          </p>}
        </>
      ) : (
        <div className={s.reportEmpty}>
          <div className={s.emptyIcon}><UsersRound size={20} aria-hidden /></div>
          <div>
            <h3>Список пока пуст</h3>
            <p className={s.note}>Добавьте гостей или отправьте общую ссылку. Ответы появятся здесь.</p>
          </div>
        </div>
      )}
      <div className={s.tools}>
        <Link className={s.outline} href={builder + "?tab=guests"} prefetch={false}>
          Управлять гостями
        </Link>
        <Link className={s.textAction} href={builder + "?tab=guests&section=rsvp"} prefetch={false}>
          Настроить анкету
        </Link>
      </div>
      {replies > 0 && <details className={s.replies}>
        <summary>Последние ответы и пожелания <ChevronDown size={16} aria-hidden /></summary>
        {recent.length > 0 && (
          <ul className={s.responses}>
            {recent.map((guest) => {
              const partner = guest.partnerName || guest.plusOneName;
              const pair = Boolean(partner && (guest.isCouple || guest.hasPlusOne));
              const declined = guest.status === "DECLINED";
              const alone = !declined && guest.isCouple &&
                (guest.attendanceChoice === "PRIMARY" || guest.attendanceChoice === "PARTNER");
              return (
                <li key={guest.id}>
                  <span>{guest.name}{pair ? " и " + partner : ""}</span>
                  <span>{declined ? (pair ? "Не придут" : "Не придёт") : alone
                    ? "Только " + (guest.attendanceChoice === "PARTNER" ? partner ?? "второй гость" : guest.name)
                    : pair ? "Придут оба" : guest.hasPlusOne ? "Придёт со спутником" : "Придёт"}</span>
                </li>
              );
            })}
          </ul>
        )}
        {stats.accepted > 0 && <dl className={s.preferences}>
          <div><dt>Заявок на трансфер</dt><dd>{transfer}</dd></div>
          <div><dt>Меню</dt>
            <dd>{food.length ? food.map(([name, count]) => name + ": " + count).join(" · ") : "Пока не выбрали"}</dd>
          </div>
          <div><dt>Напитки</dt>
            <dd>{beverages.length ? beverages.map(key => drinkLabels[key] + ": " + drinks[key]).join(" · ") : "Пока не выбрали"}</dd>
          </div>
        </dl>}
      </details>}
    </section>
  );
}

function TeamBrief({ site, builder }: { site: Project; builder: string }) {
  const count = site._count.crewTimings;
  const members = site.crewWorkspace?._count.members ?? 0;
  return (
    <section className={s.team} id="team" aria-labelledby="team-heading">
      <div className={s.sectionHeading}>
        <div>
          <h2 id="team-heading">День свадьбы</h2>
          <p className={s.sectionMeta}>План доступен только вам и команде</p>
        </div>
        <span className={s.privacyMark} aria-hidden="true">
          <LockKeyhole size={15} aria-hidden />
        </span>
      </div>
      <dl className={s.teamStats}>
        <div><dt>Задач в плане</dt><dd>{count}</dd></div>
        <div><dt>Активных доступов</dt><dd>{members}</dd></div>
      </dl>
      <div className={s.tools}>
        <Link className={s.outline} href={"/team/" + encodeURIComponent(site.id) + "?owner=1"} prefetch={false}>
          Кабинет команды <ArrowUpRight size={15} aria-hidden />
        </Link>
        <Link className={s.textAction} href={builder + "?tab=guests&section=day"} prefetch={false}>
          {count ? "Изменить тайминг" : "Составить тайминг"}
        </Link>
      </div>
    </section>
  );
}

function CoverPrint({ site }: { site: Project }) {
  const data = site.data;
  const extras = parseSiteExtras(data?.customContent ?? null);
  const photo = isPhotoTheme(site.theme) ? site.heroImageMobile ?? site.heroImageDesktop ?? extras.coverPhoto : null;
  return (
    <div className={s.photoMat} aria-hidden="true">
      <span className={s.print}>
        <span className={s.thumbnail}>
          <InvitationCover compact theme={site.theme} book={extras.russianEdition === "BOOK"} summer={extras.russianEdition === "SUMMER"}
            partnerOneName={data?.partnerOneName ?? ""} partnerTwoName={data?.partnerTwoName ?? ""}
            weddingDate={data?.weddingDate.toISOString().slice(0,10) ?? ""}
            venueName={data?.venueName ?? undefined}
            photo={photo} coverLayout={extras.coverLayout} coverFont={extras.coverFont}
            casketCrop={site.heroImageMobile && site.heroImageMobile !== site.heroImageDesktop ? extras.casketMobileCrop : extras.casketCrop}
            coverFocusMobile={extras.coverFocusMobile} coverFocusDesktop={extras.coverFocusDesktop}
            templateLayout={extras.templateLayout} stripPhotos={extras.stripPhotos}
            photoComposer={extras.photoComposer} composerDevice="mobile" postWedding={extras.postWeddingMode} />
        </span>
      </span>
    </div>
  );
}

type Publication = Awaited<ReturnType<typeof readPublicationState>>;
function publicationStage(site: Project, state: Publication): PublicationStage {
  if (site.status === "ARCHIVED") return "archived";
  if (site.status === "DRAFT") return "draft";
  // A stale or incomplete snapshot must not be presented as a verified guest link.
  if (state?.status !== "PUBLISHED" || state.publicPath !== "/wedding/" + encodeURIComponent(site.slug)) {
    return "unverified";
  }
  return state.hasUnpublishedChanges ? "dirty" : "clean";
}

function ProjectOverview({ site, publication, filter }: { site: Project; publication: Publication; filter: Filter }) {
  const builder = "/builder/" + encodeURIComponent(site.id);
  const edition = site.theme==="EDITORIAL" && parseSiteExtras(site.data?.customContent ?? null).photoComposer?.edition;
  const slug = fixedSlug(edition || undefined);
  const theme = editorialThemes.find(item => slug ? item.slug===slug : item.code===site.theme);
  const data = site.data;
  const first = data?.partnerOneName ?? "";
  const second = data?.partnerTwoName ?? "";
  const stage = publicationStage(site, publication);
  return (
    <div className={s.overview} id="overview" tabIndex={-1} data-account-overview={site.id} key={site.id}>
      <section className={s.feature} aria-labelledby="project-heading">
        <div className={s.about}>
          <div className={s.labels}>
            <ProjectStatus status={site.status} />
            {theme && <span className={s.themeName}>{theme.name}</span>}
          </div>
          <h2 id="project-heading">{first && second ? <>{first} <i>&amp;</i> {second}</> : projectName(data)}</h2>
          {data && <div className={s.date}>
            <time dateTime={data.weddingDate.toISOString().slice(0,10)}>
              <CalendarDays size={15} aria-hidden />{calendar.format(data.weddingDate)}
            </time>
            <span>{dayLabel(data.weddingDate)}</span>
          </div>}
        </div>
        <CoverPrint site={site} />
        <ProjectActions key={site.id + stage} siteId={site.id} slug={site.slug} stage={stage}
          premiumLocked={publication?.premiumLocked ?? false}
          coverRequired={publication?.coverRequired ?? false} publishedFilter={filter === "published"} />
      </section>
      <div className={s.sheets}>
        <GuestReport site={site} builder={builder} />
        <TeamBrief site={site} builder={builder} />
      </div>
    </div>
  );
}

function ProjectList({ sites, visible, filter, chosen, guest }: {
  sites: Entry[]; visible: Entry[]; filter: Filter; chosen?: string; guest: boolean;
}) {
  const totals = new Map<string, number>();
  for (const site of sites) totals.set(site.status, (totals.get(site.status) ?? 0) + 1);
  return (
    <aside className={shell.files} id="projects" tabIndex={-1} aria-labelledby="files-title">
      <div className={shell.railHeading}>
        <span className={shell.railIcon}><FolderOpen size={19} strokeWidth={1.6} aria-hidden /></span>
        <div><h2 id="files-title">Проекты</h2></div>
      </div>
      <a className={shell.returnToProject} href="#overview">Вернуться к приглашению <ArrowRight size={14} aria-hidden /></a>
      <nav className={shell.filters} aria-label="Фильтр приглашений">
        {filters.map(([id, label, status]) => (
          <a key={id} href={accountHref(id) + "#projects"} aria-current={filter === id ? "page" : undefined}>
            <span>{label}</span><small>{status ? totals.get(status) ?? 0 : sites.length}</small>
          </a>
        ))}
      </nav>
      {visible.length ? <ul className={shell.fileList}>{visible.map((site) => (
        <li key={site.id}>
          <a href={accountHref(filter, site.id) + "#overview"} data-account-project={site.id}
            aria-current={site.id === chosen ? "true" : undefined}>
            <span className={shell.fileTitle}>{projectName(site.data)}</span>
            <span className={shell.fileMeta}>
              {site.data && <time dateTime={site.data.weddingDate.toISOString().slice(0, 10)}>{calendar.format(site.data.weddingDate)}</time>}
              <span className={shell.fileStatus} data-rail-status={site.status}>{statuses[site.status]}</span>
            </span>
            <ArrowRight className={shell.fileArrow} size={16} aria-hidden />
          </a>
        </li>
      ))}</ul> : <p className={shell.fileEmpty}>Здесь пока нет приглашений.</p>}
      {guest && <div className={shell.access}>
        <LockKeyhole size={15} aria-hidden />
        <p>Войдите, чтобы открывать приглашения с других устройств.</p>
      </div>}
    </aside>
  );
}

async function FirstProject({ guest }: { guest: boolean }) {
  const layout = await publishedLayout().catch(() => undefined);
  return (
    <section className={shell.empty} aria-labelledby="first-project-title">
      <div className={shell.welcome}>
        <h2 id="first-project-title">Создайте первое приглашение</h2>
        <p>Начните с имён и даты свадьбы. Здесь вы сможете менять приглашение и следить за ответами гостей.</p>
        <Link href="/create" className={shell.primary}>Создать приглашение <ArrowRight size={17} aria-hidden /></Link>
        {guest && <p className={shell.accessInline}><LockKeyhole size={14} aria-hidden /> Можно начать без регистрации</p>}
      </div>
      <div className={shell.catalog}>
        <h3 className={shell.catalogHead}>Коллекция приглашений</h3>
        <div className={shell.catalogGrid}>
          {selectableEditorialThemes.map((theme) => {
            const demo = makeEditorialDemo(theme);
            return <Link key={theme.slug} className={shell.catalogCard} href={"/demo/" + theme.slug} prefetch={false}
              data-style={theme.slug} data-photo-required={requiresCoverPhoto(theme.code,editionForSlug(theme.slug))}>
              <span className={shell.catalogCover} aria-hidden="true">
                <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName} partnerTwoName={demo.partnerTwoName}
                  weddingDate={demo.weddingDate} photo={demo.coverPhoto} photoComposer={demo.photoComposer}
                  templateLayout={theme.slug==="eshche-kadr" ? layout : undefined} stripPhotos={demo.stripPhotos} />
              </span>
              <span className={shell.catalogName}>{theme.name} <ArrowUpRight size={15} aria-hidden /></span>
            </Link>;
          })}
        </div>
      </div>
    </section>
  );
}

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ state?: string | string[]; project?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role === "ADMIN") redirect("/admin/dashboard");
  const guest = !user || user.provider === "ANONYMOUS";
  const sites = user ? await projectsFor(user.id) : [];
  const [filter, , status] = filters.find(entry => entry[0] === params.state) ?? filters[0];
  const next = encodeURIComponent(accountHref(filter, typeof params.project === "string" ? params.project : undefined));
  const visible = status ? sites.filter(site => site.status === status) : sites;
  const choice = visible.find(site => site.id === params.project) ?? visible[0];
  const [active, publication] = user && choice ? await Promise.all([
    selectedProject(user.id, choice.id),
    readPublicationState(choice.id, user).catch(() => null),
  ]) : [null, null];
  return (
    <main className={s.desk + " " + shell.page} data-testid="studio-dashboard" data-account-layout="atelier-ledger">
      <InstallTip anonymous={guest && sites.length > 0} />
      <header className={shell.mast}>
        <div className={shell.mastInner}>
          <div className={shell.mastBrand}>
            <Link href="/" className={shell.wordmark} aria-label="Пара зовёт, на главную">пара зовёт<span>.</span></Link>
            <span className={shell.mastCaption}>Личный кабинет</span>
          </div>
          <div className={shell.identity}>
            {guest ? <>
              <Link className={shell.signIn} href={"/login?next=" + next}>
                <UserRound size={17} aria-hidden /> Войти
              </Link>
              <Link className={shell.join} href={"/login?mode=register&next=" + next}>Регистрация</Link>
            </> : <><span className={shell.accountName}>{user.name || user.email || "Аккаунт"}</span><LogoutButton /></>}
          </div>
        </div>
      </header>
      <div className={shell.inner}>
        <div className={shell.heading}>
          <div>
            <h1>Мои <i>приглашения</i></h1>
            {guest && sites.length > 0 && <p className={shell.kicker}><LockKeyhole size={13} aria-hidden /> Только в этом браузере</p>}
          </div>
          {sites.length > 0 && <div className={shell.headingTools}>
            <a className={shell.switcher} href="#projects"><PanelLeft size={16} aria-hidden /> Проекты ({sites.length})</a>
            <Link className={shell.topCreate} href="/create" aria-label="Новое приглашение">
              <Plus size={16} aria-hidden /><span>Создать<span className={shell.desktopWord}> приглашение</span></span>
            </Link>
          </div>}
        </div>
        {sites.length ? (
          <div className={shell.workspace}>
            <ProjectList sites={sites} visible={visible} filter={filter} chosen={active?.id} guest={guest} />
            <div className={shell.active}>
              {active ? <ProjectOverview site={active} publication={publication} filter={filter} />
                : <section id="overview" tabIndex={-1} className={shell.emptyFilter} aria-labelledby="empty-filter-title">
                  <FolderOpen size={27} strokeWidth={1.4} aria-hidden />
                  <h2 id="empty-filter-title">В этой категории пока пусто</h2>
                  <p>Выберите другое приглашение или начните новое.</p>
                  <Link className={shell.allProjects} href="/dashboard">Все приглашения <ArrowRight size={15} aria-hidden /></Link>
                </section>}
            </div>
          </div>
        ) : <FirstProject guest={guest} />}
        <footer className={shell.footer}>
          <span>Пара зовёт <i /> Кабинет пары</span>
          <Link href="/privacy">Конфиденциальность</Link>
          <Link href="/terms">Условия использования</Link>
        </footer>
      </div>
    </main>
  );
}
