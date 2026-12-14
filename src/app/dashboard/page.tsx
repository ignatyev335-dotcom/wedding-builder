import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Download, FolderClosed, Link2, Plus, UserRound, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/ui/logout-button";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

import w from "../create/workspace.module.css";
import s from "./dashboard.module.css";
import { ProjectActions } from "./project-actions";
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
    select: { id: true, status: true, theme: true, data: { select: dateSelect } },
  });
}

async function selectedProject(userId: string, id: string) {
  return prisma.weddingSite.findFirst({
    where: { id, userId },
    select: {
      id: true, slug: true, status: true, theme: true, isPremium: true, removeBranding: true,
      heroImageDesktop: true, heroImageMobile: true,
      data: { select: dateSelect },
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

function GuestReport({ site, builder }: { site: Project; builder: string }) {
  const { stats, replies, transfer, drinks, food } = guestSummary(site.guests);
  const recent = site.guests.filter((guest) => guest.respondedAt && guest.status !== "PENDING").slice(0, 4);
  const progress = stats.invitations ? Math.round(replies * 100 / stats.invitations) : 0;
  return (
    <section className={s.sheet} id="guests" aria-labelledby="guest-heading">
      <div className={s.sheetTop}>
        <span className={s.eyebrow}>Гостевая книга</span>
        <h2 id="guest-heading">Гости и ответы</h2>
      </div>
      {stats.total ? (
        <>
          <dl className={w.totals}>
            <div><dt>Придут</dt><dd>{stats.accepted}</dd></div>
            <div><dt>Не придут</dt><dd>{stats.declined}</dd></div>
            <div><dt>Ждём ответ</dt><dd>{stats.pending}</dd></div>
          </dl>
          <div className={w.progress}>
            <span>Ответов на приглашения: {replies} из {stats.invitations}</span>
            <strong>{progress}%</strong>
            <progress aria-label="Доля ответов" value={replies} max={stats.invitations} />
          </div>
          <details className={w.options}>
            <summary>Последние ответы и пожелания <ChevronDown size={16} /></summary>
            <div className={w.extra}>
              {recent.length ? (
                <ul className={w.responses}>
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
                          : pair ? "Придут оба" : "Придёт"}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className={w.minor}>Ответов пока нет.</p>}
              <dl className={w.preferences}>
                <div><dt>Заявок на трансфер</dt><dd>{transfer}</dd></div>
                <div>
                  <dt>Меню</dt>
                  <dd>{food.length ? food.map(([name, count]) => name + ": " + count).join(" · ") : "Пока не выбрали"}</dd>
                </div>
                <div>
                  <dt>Напитки</dt>
                  <dd>Вино: {drinks.WINE} · Шампанское: {drinks.CHAMPAGNE} · Крепкое: {drinks.STRONG} · Без алкоголя: {drinks.NONE}</dd>
                </div>
              </dl>
            </div>
          </details>
        </>
      ) : (
        <p className={w.minor}>Добавьте имена для персональных ссылок. Ответы по общей ссылке тоже появятся здесь.</p>
      )}
      <div className={s.tools}>
        <Link className={s.secondary} href={builder + "?tab=guests"} prefetch={false}>
          <UsersRound size={16} aria-hidden /> Управлять гостями
        </Link>
        {stats.total > 0 && <a className={w.navLink} href={"/api/wedding-sites/" + encodeURIComponent(site.id) + "/guests/export"}>
          <Download size={16} aria-hidden /> Скачать CSV
        </a>}
        <Link className={w.navLink} href={builder + "?tab=guests&section=rsvp"} prefetch={false}>
          Настроить анкету <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function ProjectOverview({ site }: { site: Project }) {
  const builder = "/builder/" + encodeURIComponent(site.id);
  const theme = editorialThemes.find((item) => item.code === site.theme);
  const data = site.data;
  const first = data?.partnerOneName ?? "";
  const second = data?.partnerTwoName ?? "";
  const published = site.status === "PUBLISHED";
  return (
    <div className={s.overview} data-account-overview={site.id}>
      <nav className={s.jump} aria-label="Разделы приглашения">
        <a href="#overview">Обзор</a><a href="#guests">Гости и ответы</a><a href="#sharing">Ссылка и доступ</a>
      </nav>
      <section className={s.feature} id="overview" aria-labelledby="project-heading">
        <div className={s.photoMat} aria-hidden="true">
          <div className={s.thumbnail}>
            <InvitationCover compact theme={theme?.code ?? "CLASSIC"}
              partnerOneName={first} partnerTwoName={second}
              weddingDate={data?.weddingDate.toISOString().slice(0, 10) ?? ""}
              photo={site.heroImageMobile ?? site.heroImageDesktop} />
          </div>
        </div>
        <div className={s.about}>
          <div className={s.labels}>
            <ProjectStatus status={site.status} />
            {site.isPremium && <span className={s.eyebrow}>Премиум</span>}
          </div>
          <h2 id="project-heading">{first && second ? <>{first} <i>&amp;</i> {second}</> : projectName(data)}</h2>
          {data && <p className={s.date}><CalendarDays size={16} aria-hidden /> {calendar.format(data.weddingDate)} <span>· {dayLabel(data.weddingDate)}</span></p>}
          <div className={s.tools}>
            <Link className={w.primary} href={builder} prefetch={false}>
              Редактировать <ArrowRight size={17} aria-hidden />
            </Link>
            {!published && <Link className={s.secondary} href={builder + "?tab=publish"} prefetch={false}>
              {site.status === "ARCHIVED" ? "Опубликовать снова" : "К публикации"}
            </Link>}
          </div>
        </div>
      </section>
      <div className={s.sheets}>
        <GuestReport site={site} builder={builder} />
        <section className={s.sheet} id="sharing" aria-labelledby="sharing-heading">
          <div className={s.sheetTop}>
            <span className={s.eyebrow}>Публикация</span>
            <h2 id="sharing-heading">Ссылка и доступ</h2>
          </div>
          <p className={s.sheetNote}>{published ? "Откройте гостевую версию или скопируйте ссылку. Правки станут видны гостям после обновления публикации."
            : site.status === "ARCHIVED" ? "Ссылка закрыта для гостей. Черновик и уже полученные ответы на месте."
              : "Гости ещё не видят приглашение. Проверьте страницу перед публикацией."}</p>
          <ProjectActions key={site.id} siteId={site.id} slug={site.slug} published={published}
            premium={site.isPremium} removeBranding={site.removeBranding} />
          <Link className={w.navLink} href={builder + "?tab=publish"} prefetch={false}>
            <Link2 size={16} aria-hidden /> {published ? "Настроить PIN и публикацию" : "Открыть настройки публикации"}
          </Link>
        </section>
      </div>
    </div>
  );
}

function ProjectList({ sites, visible, filter, chosen }: {
  sites: Entry[]; visible: Entry[]; filter: Filter; chosen?: string;
}) {
  return (
    <aside className={s.files} aria-labelledby="files-title">
      <div className={s.fileHead}><FolderClosed size={17} aria-hidden /><h2 id="files-title">Мои приглашения</h2></div>
      <nav className={s.filters} aria-label="Фильтр приглашений">
        {filters.map(([id, label, status]) => (
          <Link key={id} href={accountHref(id)} prefetch={false} aria-current={filter === id ? "page" : undefined}>
            {label} <span>{status ? sites.filter(site => site.status === status).length : sites.length}</span>
          </Link>
        ))}
      </nav>
      {visible.length ? <ul className={s.fileList}>{visible.map((site) => (
        <li key={site.id}>
          <Link href={accountHref(filter, site.id)} prefetch={false} data-account-project={site.id}
            aria-current={site.id === chosen ? "true" : undefined}>
            <span className={s.fileEntry}>
              <strong>{projectName(site.data)}</strong>
              <small>{site.data ? calendar.format(site.data.weddingDate) + " · " : ""}{statuses[site.status]}</small>
            </span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        </li>
      ))}</ul> : <p className={s.fileEmpty}>В этой категории пока нет приглашений.</p>}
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
  const active = user && choice ? await selectedProject(user.id, choice.id) : null;
  const returnTo = accountHref(filter, active?.id);
  return (
    <main className={w.page} data-testid="studio-dashboard">
      <header className={w.bar}>
        <Link href="/" className={w.logo} aria-label="Vowly, на главную">vowly</Link>
        <div className={w.identity}>
          {guest ? <Link className={w.navLink} href={"/login?next=" + encodeURIComponent(returnTo)}>
            <UserRound size={17} aria-hidden /> Войти в аккаунт
          </Link> : <><span>{user.email || user.name}</span><LogoutButton /></>}
        </div>
      </header>
      <div className={w.organizer}>
        <div className={s.heading}>
          <div>
            <p className={s.eyebrow}>Свадебная студия</p>
            <h1 className={w.title}>Личный кабинет</h1>
            <p className={s.intro}>Ваши приглашения, ссылки для гостей и ответы на анкеты.</p>
          </div>
          {sites.length > 0 && <Link href="/create" className={w.primary}><Plus size={18} aria-hidden /> Новое приглашение</Link>}
        </div>
        {guest && <aside className={s.access} aria-label="Как сохранить доступ">
          <UserRound size={17} aria-hidden />
          <p><strong>{user ? "Вы работаете без аккаунта." : "Начните без регистрации."}</strong>{" "}
            {user ? "Черновики открываются в этом браузере. Есть аккаунт? Войдите, чтобы сохранить их в нём."
              : "Чтобы вернуться к черновику без входа, откройте кабинет в том же браузере."}</p>
        </aside>}
        {sites.length ? <div className={s.workspace}>
          <ProjectList sites={sites} visible={visible} filter={filter} chosen={active?.id}/>
          {active ? <ProjectOverview site={active} /> : <section className={s.emptyState}>
            <h2>Здесь пока пусто</h2><p>Откройте все приглашения или начните новое.</p>
            <Link className={s.secondary} href="/dashboard">Все приглашения <ArrowRight size={16} aria-hidden /></Link>
          </section>}
        </div> : <FirstProject />}
      </div>
    </main>
  );
}
