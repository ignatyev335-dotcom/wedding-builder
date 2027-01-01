import { installMetadata } from "@/features/studio/install";
import { InstallTip } from "@/features/studio/install-tip";
import { designPreset } from "@/invitations/presets";
import { Names } from "@/invitations/interactive-scenes";
import { fixedSlug } from "@/invitations/registry";
import {
  ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, LockKeyhole, Plus, UserRound, UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/ui/logout-button";
import { parseSiteExtras } from "@/features/constructor/lib/site-extras";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { Wordmark } from "@/features/landing/site-header";
import { editorialThemes, isPhotoTheme } from "@/features/onboarding/lib/editorial-themes";
import { PlanningShelf } from "@/features/planning/planning-shelf";
import { drinkKinds, drinkLabels, guestFields, type GuestReport as Report } from "@/features/planning/guest-answers";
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
        select: guestFields,
      },
    },
  });
}
type Project = NonNullable<Awaited<ReturnType<typeof selectedProject>>>;
type Entry = Awaited<ReturnType<typeof projectsFor>>[number];

function accountHref(id: string) {
  return "/dashboard?project=" + encodeURIComponent(id);
}
function projectName(data: Entry["data"]) {
  return [data?.partnerOneName, data?.partnerTwoName].filter(Boolean).join(" и ") || "Приглашение";
}
function ProjectStatus({ status }: Pick<Entry, "status">) {
  return <span className={s.state} data-account-status={status}>{statuses[status]}</span>;
}

function GuestReport({ site, builder, report }: { site: Project; builder: string; report: Report }) {
  const { stats, replies, transfer, passengers, drinks, food, parties, noMeal, noDrink, noTransport } = report;
  const recent = site.guests.filter((guest) => guest.respondedAt && guest.status !== "PENDING").slice(0, 4);
  const beverages = drinkKinds.filter(key => drinks[key] > 0);
  const progress = stats.invitations ? Math.round(replies * 100 / stats.invitations) : 0;
  return (
    <section className={s.report} id="guests" aria-labelledby="guest-heading">
      <div className={s.sectionHeading}>
        <div>
          <h2 id="guest-heading">Гости и ответы</h2>
          <p className={s.sectionMeta}>Приглашены: {stats.total} чел.</p>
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
            Пары и спутники учтены по людям. Если из пары придёт один, второе место отнесено к отказам.
          </p>}
        </>
      ) : (
        <div className={s.reportEmpty}>
          <div className={s.emptyIcon}><UsersRound size={20} aria-hidden /></div>
          <div>
            <h3>Список пока пуст</h3>
            <p className={s.note}>Добавьте гостей по именам или поделитесь общей ссылкой после публикации. Ответы появятся здесь.</p>
          </div>
        </div>
      )}
      {stats.accepted > 0 && <>
        <details className={s.replies}>
          <summary>Подтверждённые места: {stats.accepted} <ChevronDown size={16} aria-hidden /></summary>
          <p className={s.note}>Анкет с подтверждением: {parties.length}. Напитки и транспорт указаны на анкету.</p>
          <ul className={s.roster}>
            {parties.map(({ id, people, drinks, transport, roles }) => <li key={id}>
              {roles !== "single" && <span>{roles === "plus" ? "Со спутником" :
                roles === "both" ? "Пара" : "Один гость из пары"}</span>}
              {people.map(({ name, meal }, index) => <div key={index}>
                <strong>{name}</strong> · {meal || "Меню не выбрано"}
              </div>)}
              <span>{drinks.map(kind => drinkLabels[kind]).join(", ") || "Напитки не выбраны"}
                {" · "}{transport === "TRANSFER" ? "Нужен трансфер" : transport === "OWN_CAR" ? "Своя машина" :
                  transport === "SELF" ? "Самостоятельно" : "Транспорт не указан"}</span>
            </li>)}
          </ul>
        </details>
        <dl className={s.preferences}>
          <div><dt>Меню по людям</dt>
            <dd>{[...food.map(([name, count]) => name + ": " + count), noMeal && "Без выбора: " + noMeal].filter(Boolean).join(" · ")}</dd>
          </div>
          <div><dt>Напитки по анкетам</dt>
            <dd>{[...beverages.map(key => drinkLabels[key] + ": " + drinks[key]), noDrink && "Без выбора: " + noDrink].filter(Boolean).join(" · ")}</dd>
            <dd>В анкете можно выбрать несколько напитков.</dd>
          </div>
          <div><dt>Трансфер: заявок {transfer}</dt>
            <dd>Мест в этих приглашениях: {passengers}. Анкет без ответа о транспорте: {noTransport}.</dd>
            {transfer > 0 && <details className={s.replies}>
              <summary>Кому нужен трансфер <ChevronDown size={16} aria-hidden /></summary>
              <ul className={s.roster}>
                {parties.filter(p => p.transport === "TRANSFER").map(p =>
                  <li key={p.id}>{p.people.map(person => person.name).join(" и ")}</li>)}
              </ul>
            </details>}
          </div>
        </dl>
      </>}
      {site.status === "ARCHIVED" ? <p className={s.note}>Приглашение в архиве. Ответы доступны для просмотра.</p> :
        stats.accepted > 0 && <a className={s.textAction} href="#planning">Применить ответы в расчётах <ArrowRight size={16} aria-hidden /></a>}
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
              const partner = guest.isCouple ? guest.partnerName : guest.plusOneName;
              const pair = Boolean(partner && (guest.isCouple || guest.hasPlusOne));
              const declined = guest.status === "DECLINED";
              const alone = !declined && guest.isCouple &&
                (guest.attendanceChoice === "PRIMARY" || guest.attendanceChoice === "PARTNER");
              return (
                <li key={guest.id}>
                  <span>{guest.name.trim() || "Без имени"}{pair ? " и " + partner : ""}</span>
                  <span>{declined ? (pair ? "Не придут" : "Не придёт") : alone
                    ? "Только " + (guest.attendanceChoice === "PARTNER" ? partner ?? "второй гость" : guest.name)
                    : pair ? "Придут оба" : guest.hasPlusOne ? "Придёт со спутником" : "Придёт"}</span>
                </li>
              );
            })}
          </ul>
        )}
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
  const strip = designPreset(extras.photoComposer?.edition).coverLimit > 1;
  const photo = !isPhotoTheme(site.theme) ? null : strip
    ? site.heroImageDesktop ?? extras.coverPhoto ?? site.heroImageMobile
    : site.heroImageMobile ?? site.heroImageDesktop ?? extras.coverPhoto;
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
            templateLayout={extras.photoComposer?.edition==="KADR" ? extras.templateLayout : extras.templateLayouts?.[extras.photoComposer?.edition ?? ""]} stripPhotos={extras.stripPhotos}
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

function ProjectOverview({ site, publication, guest }: { site: Project; publication: Publication; guest: boolean }) {
  const edition = site.theme==="EDITORIAL" && parseSiteExtras(site.data?.customContent ?? null).photoComposer?.edition;
  const slug = fixedSlug(edition || undefined);
  const theme = editorialThemes.find(item => slug ? item.slug===slug : item.code===site.theme);
  const data = site.data;
  const first = data?.partnerOneName ?? "";
  const second = data?.partnerTwoName ?? "";
  const stage = publicationStage(site, publication);
  return (
    <div className={s.overview}>
      <section className={s.feature} aria-labelledby="project-heading">
        <CoverPrint site={site} />
        <div className={s.labels}>
          <ProjectStatus status={site.status} />
          {theme && <span>{theme.name}</span>}
        </div>
        <h2 id="project-heading" aria-label={projectName(data)}
          data-long={Math.max(first.length, second.length) > 11 || first.length + second.length > 15}>
          {first && second ? <Names s={{ names: s.couple, and: s.and }} couple={[first, second]} /> : projectName(data)}
        </h2>
        {data && <div className={s.date}>
          <time dateTime={data.weddingDate.toISOString().slice(0,10)}>
            <CalendarDays size={17} aria-hidden />{calendar.format(data.weddingDate)}
          </time>
          <span>{dayLabel(data.weddingDate)}</span>
        </div>}
        <ProjectActions key={site.id + stage} siteId={site.id} slug={site.slug} stage={stage}
          premiumLocked={publication?.premiumLocked ?? false}
          coverRequired={publication?.coverRequired ?? false} />
      </section>
      <InstallTip anonymous={guest}/>
    </div>
  );
}

function InvitationChooser({ sites, chosen }: { sites: Entry[]; chosen: string }) {
  return (
    <details className={shell.chooser}>
      <summary data-account-project-toggle="">
        <span>Сменить<span className={shell.desktopWord}> приглашение</span> ({sites.length})</span>
        <ChevronDown size={16} aria-hidden />
      </summary>
      <ul className={shell.fileList}>{sites.map((site) => (
        <li key={site.id}>
          <a href={accountHref(site.id)} data-account-project={site.id}
            aria-current={site.id === chosen ? "true" : undefined}>
            <span className={shell.fileTitle}>{projectName(site.data)}</span>
            <span className={shell.fileMeta}>
              {site.data && <time dateTime={site.data.weddingDate.toISOString().slice(0, 10)}>{calendar.format(site.data.weddingDate)}</time>}
              <span data-rail-status={site.status}>{statuses[site.status]}</span>
            </span>
            <ArrowRight className={shell.fileArrow} size={16} aria-hidden />
          </a>
        </li>
      ))}</ul>
    </details>
  );
}

function FirstProject({ guest, next }: { guest: boolean; next: string }) {
  return (
    <section className={shell.welcome} aria-labelledby="first-project-title">
      <div className={shell.intro}>
        <h2 id="first-project-title">Создайте первое приглашение</h2>
        <p>Укажите имена и дату свадьбы. Здесь можно будет редактировать приглашение и следить за ответами гостей.</p>
        <Link href="/create" className={shell.primary}>Создать приглашение <ArrowRight size={18} aria-hidden /></Link>
        {guest && <p className={shell.accessInline}>Без входа черновик останется в этом браузере.</p>}
        {guest && <Link className={shell.recover} href={"/login?next=" + next}>
          Уже есть приглашение? Войти <ArrowUpRight size={16} aria-hidden />
        </Link>}
      </div>
      <div className={shell.picture} aria-hidden="true" />
    </section>
  );
}
export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ project?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role === "ADMIN") redirect("/admin/dashboard");
  const guest = !user || user.provider === "ANONYMOUS";
  const sites = user ? await projectsFor(user.id) : [];
  const choice = sites.find(site => site.id === params.project)
    ?? sites.find(site => site.status !== "ARCHIVED") ?? sites[0];
  const next = encodeURIComponent(typeof params.project === "string" ? accountHref(params.project) : "/dashboard");
  const [active, publication] = user && choice ? await Promise.all([
    selectedProject(user.id, choice.id),
    readPublicationState(choice.id, user).catch(() => null),
  ]) : [null, null];
  const builder = active ? "/builder/" + encodeURIComponent(active.id) : "";
  const report = active && guestSummary(active.guests);
  return (
    <main className={shell.page} data-testid="studio-dashboard" data-account-layout="atelier-ledger">
      <header className={shell.mast}>
        <Link href="/" className={shell.wordmark} aria-label="Пара зовёт, на главную"><Wordmark /></Link>
        <div className={shell.identity}>
          {guest ? <Link className={shell.signIn} href={"/login?next=" + next}>
            <UserRound size={18} aria-hidden /> Войти
          </Link> : <LogoutButton />}
        </div>
      </header>
      <div>
        <div className={shell.heading}>
          <div>
            <h1>Личный <i>кабинет</i></h1>
            {!guest && <p className={shell.kicker}>{user.name || user.email || "Аккаунт"}</p>}
            {guest && sites.length > 0 && <div className={shell.kicker}>
              <span><LockKeyhole size={15} aria-hidden /> Только в этом браузере</span>
              <Link href={"/login?mode=register&next=" + next}>Сохранить в аккаунте</Link>
            </div>}
          </div>
          {sites.length > 0 && <div className={shell.headingTools}>
            {sites.length > 1 && choice && <InvitationChooser key={choice.id} sites={sites} chosen={choice.id} />}
            <Link className={shell.topCreate} href="/create" aria-label="Новое приглашение">
              <Plus size={18} aria-hidden /><span>Создать<span className={shell.desktopWord}> приглашение</span></span>
            </Link>
          </div>}
        </div>
        {active && <nav className={shell.jumps} aria-label="Разделы кабинета">
          <a href="#guests">Гости и ответы <ChevronDown size={16} aria-hidden /></a>
          <a href="#planning">Подготовка <ChevronDown size={16} aria-hidden /></a>
        </nav>}
        <div className={shell.workspace} id="overview" tabIndex={-1} data-account-overview={active?.id}>
          {active ? <ProjectOverview site={active} publication={publication} guest={guest} /> : <FirstProject guest={guest} next={next} />}
          <PlanningShelf key={"planning:" + active?.id} project={active && active.status !== "ARCHIVED" && report ? {
            id: active.id, accepted: report.stats.accepted, forms: report.parties.length, transfer: report.transfer,
            meals: report.stats.accepted - report.noMeal, drinks: report.parties.length - report.noDrink,
          } : undefined} />
          {active && report && <div className={s.overview} key={active.id}>
            <div className={s.sheets}>
              <GuestReport site={active} builder={builder} report={report} />
              <TeamBrief site={active} builder={builder} />
            </div>
          </div>}
        </div>
        <footer className={shell.footer}>
          <Link href="/">На главную</Link>
          <Link href="/support">Поддержка</Link>
          <Link href="/privacy">Конфиденциальность</Link>
          <Link href="/terms">Условия использования</Link>
        </footer>
      </div>
    </main>
  );
}
