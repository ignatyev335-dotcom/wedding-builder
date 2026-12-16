import {
  ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, Layers, LockKeyhole, Plus, UserRound, UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/ui/logout-button";
import { parseSiteExtras } from "@/features/constructor/lib/site-extras";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { readPublicationState } from "@/features/wedding/server/publication";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

import w from "../create/workspace.module.css";
import s from "./dashboard.module.css";
import { ProjectActions, type PublicationStage } from "./project-actions";
import { dayLabel, guestSummary } from "./summary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Личный кабинет | Vowly",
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
      id: true, slug: true, status: true, theme: true, isPremium: true,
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
        <h2 id="guest-heading">Гости и ответы</h2>
        {stats.total > 0 && <a className={s.export} href={"/api/wedding-sites/" + encodeURIComponent(site.id) + "/guests/export"}
          aria-label="Скачать CSV" title="Скачать CSV"><Download size={16} aria-hidden /> CSV</a>}
      </div>
      {stats.total ? (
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
            Пары и спутники учтены по людям. Одно приглашение может быть на двоих.
          </p>}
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
        </>
      ) : (
        <p className={s.note}>Добавьте гостей, чтобы подготовить персональные ссылки. Ответы по общей ссылке тоже появятся здесь.</p>
      )}
      <div className={s.tools}>
        <Link className={s.outline} href={builder + "?tab=guests"} prefetch={false}>
          <UsersRound size={16} aria-hidden /> Управлять гостями
        </Link>
        <Link className={s.textAction} href={builder + "?tab=guests&section=rsvp"} prefetch={false}>
          Настроить анкету <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function TeamBrief({ site, builder }: { site: Project; builder: string }) {
  const count = site._count.crewTimings;
  const members = site.crewWorkspace?._count.members ?? 0;
  return (
    <section className={s.team} id="team" aria-labelledby="team-heading">
      <div className={s.sectionHeading}>
        <h2 id="team-heading">День свадьбы</h2>
        <LockKeyhole size={17} aria-hidden />
      </div>
      {count || members ? (
        <dl className={s.teamStats}>
          <div><dt>Задач в плане</dt><dd>{count}</dd></div>
          <div><dt>Активных доступов</dt><dd>{members}</dd></div>
        </dl>
      ) : (
        <p className={s.note}>Составьте тайминг сами или пригласите организатора. В кабинете команды можно распределить задачи и обсудить детали.</p>
      )}
      <div className={s.tools}>
        <Link className={s.outline} href={"/team/" + encodeURIComponent(site.id) + "?owner=1"} prefetch={false}>
          Кабинет команды <ArrowUpRight size={17} aria-hidden />
        </Link>
        <Link className={s.textAction} href={builder + "?tab=guests&section=day"} prefetch={false}>
          {count ? "Изменить тайминг" : "Составить тайминг"} <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <p className={s.explainer}>Гости не видят рабочий план и комментарии.</p>
    </section>
  );
}

function CoverPrint({ site }: { site: Project }) {
  const data = site.data;
  const extras = parseSiteExtras(data?.customContent ?? null);
  const photo = isPhotoTheme(site.theme) ? site.heroImageMobile ?? site.heroImageDesktop ?? extras.coverPhoto : null;
  return (
    <a className={s.photoMat} href={"/wedding/" + encodeURIComponent(site.slug) + "?preview=1"}
      aria-label="Посмотреть черновик в новой вкладке" target="_blank" rel="noopener noreferrer">
      <span className={s.print} aria-hidden="true">
        <span className={s.thumbnail}>
          <InvitationCover compact theme={site.theme}
            partnerOneName={data?.partnerOneName ?? ""} partnerTwoName={data?.partnerTwoName ?? ""}
            weddingDate={data?.weddingDate.toISOString().slice(0,10) ?? ""}
            ceremonyTime={data?.ceremonyTime ?? undefined} venueName={data?.venueName ?? undefined}
            photo={photo} coverLayout={extras.coverLayout} coverFont={extras.coverFont}
            coverFocusMobile={extras.coverFocusMobile} coverFocusDesktop={extras.coverFocusDesktop}
            photoComposer={extras.photoComposer} composerDevice="mobile" postWedding={extras.postWeddingMode} />
        </span>
        <span className={s.seal}>v</span>
      </span>
    </a>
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
  const theme = editorialThemes.find((item) => item.code === site.theme);
  const data = site.data;
  const first = data?.partnerOneName ?? "";
  const second = data?.partnerTwoName ?? "";
  const stage = publicationStage(site, publication);
  return (
    <div className={s.overview} id="overview" data-account-overview={site.id} key={site.id}>
      <section className={s.feature} aria-labelledby="project-heading">
        <CoverPrint site={site} />
        <div className={s.about}>
          <div className={s.labels}>
            <ProjectStatus status={site.status} />
            {theme && <span>{theme.name}</span>}
            {site.isPremium && <span>Премиум</span>}
          </div>
          <h2 id="project-heading">{first && second ? <>{first} <i>&amp;</i> {second}</> : projectName(data)}</h2>
          {data && <p className={s.date}>
            <CalendarDays size={16} aria-hidden />
            <time dateTime={data.weddingDate.toISOString().slice(0,10)}>{calendar.format(data.weddingDate)}</time>
            <span>{dayLabel(data.weddingDate)}</span>
          </p>}
        </div>
        <ProjectActions key={site.id + stage} siteId={site.id} slug={site.slug} stage={stage}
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
  return (
    <aside className={s.files} id="projects" aria-labelledby="files-title">
      <div className={s.fileHead}><h2 id="files-title">Мои приглашения</h2><span>{sites.length}</span></div>
      <nav className={s.filters} aria-label="Фильтр приглашений">
        {filters.map(([id, label, status]) => (
          <Link key={id} href={accountHref(id) + "#projects"} prefetch={false} aria-current={filter === id ? "page" : undefined}>
            {label} <span>{status ? sites.filter(site => site.status === status).length : sites.length}</span>
          </Link>
        ))}
      </nav>
      {visible.length ? <ul className={s.fileList}>{visible.map((site) => (
        <li key={site.id}>
          <Link href={accountHref(filter, site.id) + "#overview"} prefetch={false} data-account-project={site.id}
            aria-current={site.id === chosen ? "true" : undefined}>
            <span className={s.fileEntry}>
              <strong>{projectName(site.data)}</strong>
              <small>{site.data ? calendar.format(site.data.weddingDate) + " · " : ""}{statuses[site.status]}</small>
            </span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        </li>
      ))}</ul> : <p className={s.fileEmpty}>В этой категории пока нет приглашений.</p>}
      <Link href="/create" className={s.createLink}><Plus size={17} aria-hidden /> Новое приглашение</Link>
      {guest && <p className={s.access}>
        <LockKeyhole size={16} aria-hidden />
        <span>Без входа приглашения доступны только в этом браузере. Войдите, чтобы работать и с других устройств.</span>
      </p>}
    </aside>
  );
}

function FirstProject() {
  return (
    <section className={w.empty}>
      <div>
        <h2>Создайте первое приглашение</h2>
        <p className={w.minor}>Добавьте имена и дату. Оформление можно будет изменить в редакторе.</p>
        <Link href="/create" className={w.primary}>Создать приглашение <ArrowRight size={17} /></Link>
      </div>
      <div className={w.choices}>
        {selectableEditorialThemes.map((theme) => {
          const demo = makeEditorialDemo(theme);
          return <Link key={theme.slug} className={w.choice} href={"/create?theme=" + theme.slug} prefetch={false}
            data-style={theme.slug} data-photo-required={isPhotoTheme(theme.code)}>
            <span className={w.cover} aria-hidden="true">
              <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName} partnerTwoName={demo.partnerTwoName}
                weddingDate={demo.weddingDate} photo={demo.coverPhoto} photoComposer={demo.photoComposer} />
            </span>
            <span className={w.choiceLabel}>{theme.name} <ArrowUpRight size={14} />
              {!isPhotoTheme(theme.code) && <small>Без фото</small>}
            </span>
          </Link>;
        })}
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
  const visible = status ? sites.filter(site => site.status === status) : sites;
  const choice = visible.find(site => site.id === params.project) ?? visible[0];
  const [active, publication] = user && choice ? await Promise.all([
    selectedProject(user.id, choice.id),
    readPublicationState(choice.id, user).catch(() => null),
  ]) : [null, null];
  const returnTo = accountHref(filter, active?.id);
  return (
    <main className={w.page + " " + s.desk} data-testid="studio-dashboard">
      <header className={w.bar + " " + s.bar}>
        <div className={s.brand}>
          <Link href="/" className={w.logo} aria-label="Vowly, на главную">vowly</Link>
          <h1>Личный кабинет</h1>
        </div>
        <div className={w.identity + " " + s.identity}>
          {guest ? <Link className={s.textAction} href={"/login?next=" + encodeURIComponent(returnTo)} aria-label="Войти в аккаунт">
            <UserRound size={17} aria-hidden /> <span>Войти<span className={s.longLabel}> в аккаунт</span></span>
          </Link> : <><span>{user.email || user.name}</span><LogoutButton /></>}
        </div>
      </header>
      <div className={w.organizer}>
        {sites.length ? (
          <>
            <nav className={s.shortcuts} aria-label="Приглашения">
              <a href="#projects"><Layers size={16} aria-hidden />Приглашения · {sites.length}</a>
              <Link href="/create" aria-label="Новое приглашение"><Plus size={16} aria-hidden />Создать</Link>
            </nav>
            <div className={s.workspace}>
              {active ? <ProjectOverview site={active} publication={publication} filter={filter} />
                : <section className={s.emptyState}>
                  <h2>Здесь пока пусто</h2><p>Откройте все приглашения или начните новое.</p>
                  <Link className={s.outline} href="/dashboard">Все приглашения <ArrowRight size={16} aria-hidden /></Link>
                </section>}
              <ProjectList sites={sites} visible={visible} filter={filter} chosen={active?.id} guest={guest} />
            </div>
          </>
        ) : <>
          <FirstProject />
          {guest && <p className={s.access}>
            <LockKeyhole size={16} aria-hidden />
            <span>Начните без регистрации. Чтобы вернуться к черновику без входа, откройте кабинет в том же браузере.</span>
          </p>}
        </>}
      </div>
    </main>
  );
}
