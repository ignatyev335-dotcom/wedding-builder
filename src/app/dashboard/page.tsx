import { ArrowRight, ArrowUpRight, ChevronDown, Plus, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/ui/logout-button";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

import s from "../create/workspace.module.css";
import { ProjectActions } from "./project-actions";
import { dayLabel, guestSummary } from "./summary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Мои приглашения | Vowly",
  robots: { index: false, follow: false },
};

const statuses = { PUBLISHED: "Опубликовано", DRAFT: "Черновик", ARCHIVED: "Скрыто от гостей" };
const calendar = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

async function projectsFor(userId: string) {
  return prisma.weddingSite.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, slug: true, status: true, theme: true, isPremium: true, removeBranding: true,
      heroImageDesktop: true, heroImageMobile: true,
      data: { select: { partnerOneName: true, partnerTwoName: true, weddingDate: true } },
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
type Project = Awaited<ReturnType<typeof projectsFor>>[number];

function GuestReport({ site, builder }: { site: Project; builder: string }) {
  const { stats, replies, transfer, drinks, food } = guestSummary(site.guests);
  const recent = site.guests.filter((guest) => guest.respondedAt && guest.status !== "PENDING").slice(0, 4);
  const progress = stats.invitations ? Math.round(replies * 100 / stats.invitations) : 0;
  return (
    <section className={s.report}>
      <div className={s.reportTitle}>
        <h3>Гости</h3>
        <Link className={s.navLink} href={builder + "?tab=guests"} prefetch={false}>
          <UsersRound size={16} /> {stats.total ? "Весь список" : "Добавить гостей"}
        </Link>
      </div>
      {stats.total ? (
        <>
          <dl className={s.totals}>
            <div><dt>Придут</dt><dd>{stats.accepted}</dd></div>
            <div><dt>Не придут</dt><dd>{stats.declined}</dd></div>
            <div><dt>Ждём ответ</dt><dd>{stats.pending}</dd></div>
          </dl>
          <div className={s.progress}>
            <span>Ответов на приглашения: {replies} из {stats.invitations}</span>
            <strong>{progress}%</strong>
            <progress aria-label="Доля ответов" value={replies} max={stats.invitations} />
          </div>
          <details className={s.options}>
            <summary>Последние ответы и пожелания <ChevronDown size={16} /></summary>
            <div className={s.extra}>
              {recent.length ? (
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
                          : pair ? "Придут оба" : "Придёт"}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className={s.minor}>Ответов пока нет.</p>}
              <dl className={s.preferences}>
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
        <p className={s.minor}>Добавьте имена для персональных ссылок. Ответы по общей ссылке тоже появятся здесь.</p>
      )}
    </section>
  );
}

function ProjectRow({ site }: { site: Project }) {
  const builder = "/builder/" + encodeURIComponent(site.id);
  const data = site.data;
  const theme = editorialThemes.find((item) => item.code === site.theme);
  const first = data?.partnerOneName ?? "";
  const second = data?.partnerTwoName ?? "";
  return (
    <article className={s.project} data-status={site.status}>
      <Link href={builder} prefetch={false} className={s.thumbnail}
        aria-label={"Редактировать приглашение: " + first + " и " + second}>
        <InvitationCover compact theme={theme?.code ?? "CLASSIC"}
          partnerOneName={first} partnerTwoName={second}
          weddingDate={data?.weddingDate.toISOString().slice(0, 10) ?? ""}
          photo={site.heroImageMobile ?? site.heroImageDesktop} />
      </Link>
      <section className={s.about}>
        <div className={s.status}>
          <span data-live={site.status === "PUBLISHED"}>{statuses[site.status]}</span>
          {site.isPremium && <span>Премиум</span>}
        </div>
        <h2>{data ? <>{first} <i>&amp;</i> {second}</> : "Приглашение"}</h2>
        {data && <p className={s.when}>{calendar.format(data.weddingDate)} · {dayLabel(data.weddingDate)}</p>}
        <div className={s.actions}>
          <Link className={s.primary} href={builder} prefetch={false}>
            Редактировать <ArrowRight size={17} />
          </Link>
          <Link className={s.navLink} href={builder + "?tab=publish"} prefetch={false}>
            {site.status === "PUBLISHED" ? "Публикация и доступ"
              : site.status === "ARCHIVED" ? "Опубликовать снова" : "Опубликовать"}
          </Link>
        </div>
        <ProjectActions siteId={site.id} slug={site.slug} published={site.status === "PUBLISHED"}
          premium={site.isPremium} removeBranding={site.removeBranding} />
      </section>
      <GuestReport site={site} builder={builder} />
    </article>
  );
}

function FirstProject() {
  return (
    <section className={s.empty}>
      <div>
        <h2>Выберите первое приглашение</h2>
        <p className={s.minor}>Добавьте имена и дату. Оформление можно будет изменить в редакторе.</p>
        <Link href="/create" className={s.primary}>Создать приглашение <ArrowRight size={17} /></Link>
      </div>
      <div className={s.choices}>
        {selectableEditorialThemes.map((theme) => {
          const demo = makeEditorialDemo(theme);
          return <Link key={theme.slug} className={s.choice} href={"/create?theme=" + theme.slug} prefetch={false}
            data-style={theme.slug} data-photo-required={isPhotoTheme(theme.code)}>
            <span className={s.cover} aria-hidden="true">
              <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName} partnerTwoName={demo.partnerTwoName}
                weddingDate={demo.weddingDate} photo={demo.coverPhoto} photoComposer={demo.photoComposer} />
            </span>
            <span className={s.choiceLabel}>{theme.name} <ArrowUpRight size={14} />
              {!isPhotoTheme(theme.code) && <small>Без фото</small>}
            </span>
          </Link>;
        })}
      </div>
    </section>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") redirect("/admin/dashboard");
  const guest = !user || user.provider === "ANONYMOUS";
  const sites = user ? await projectsFor(user.id) : [];
  return (
    <main className={s.page} data-testid="studio-dashboard">
      <header className={s.bar}>
        <Link href="/" className={s.logo} aria-label="Vowly, на главную">vowly</Link>
        <div className={s.identity}>
          {guest ? <Link className={s.navLink} href="/login?next=%2Fdashboard">Войти в аккаунт <ArrowUpRight size={16} /></Link> : (
            <><span>{user.email || user.name}</span><LogoutButton /></>
          )}
        </div>
      </header>
      <div className={s.organizer}>
        <div className={s.heading}>
          <div>
            <h1 className={s.title}>Мои приглашения</h1>
            {guest && <p className={s.guestNotice}>Без аккаунта доступ к редактированию хранится в cookie этого браузера. Если удалить cookie или сменить устройство, доступ потеряется.</p>}
          </div>
          {sites.length > 0 && <Link href="/create" className={s.primary}><Plus size={18} /> Новое приглашение</Link>}
        </div>
        {sites.length ? sites.map((site) => <ProjectRow key={site.id} site={site} />) : <FirstProject />}
      </div>
    </main>
  );
}
