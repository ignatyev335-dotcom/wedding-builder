import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { guestToolKeys, guestTools, planHref } from "@/features/planning/guest-plan";
import { ProjectPlanner } from "@/features/planning/project-planner";
import { ownerPlan } from "@/features/planning/server/owner-plan";
import s from "@/features/planning/planning.module.css";
import p from "@/features/planning/project.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Расчёт по ответам | Пара зовёт", robots: { index: false, follow: false }, referrer: "no-referrer",
};

export default async function ProjectPlanPage({ searchParams }: {
  searchParams: Promise<{ project?: string | string[]; tool?: string | string[] }>;
}) {
  const { project, tool } = await searchParams;
  const plan = await ownerPlan(project, tool);
  return <div className={s.page}>
    <main>
      <div className={s.workbench + " " + p.project}>
        {!plan ? <>
          <a className={s.back} href="/dashboard"><ArrowLeft size={17} aria-hidden/> В кабинет</a>
          <h1>Расчёт недоступен</h1>
          <p>Откройте активное приглашение в кабинете владельца.</p>
        </> : <>
          <header>
            <a className={s.back} href={"/dashboard?project=" + encodeURIComponent(plan.project) + "#planning"}>
              <ArrowLeft size={17} aria-hidden/> К подготовке
            </a>
            <span>{plan.title}</span>
          </header>
          <h1>{guestTools[plan.source.tool]}</h1>
          <ProjectPlanner key={plan.project + ":" + plan.source.tool} project={plan.project} source={plan.source} account={plan.account} cloud={plan.cloud}/>
          <nav aria-label="Другие расчёты по этому приглашению">
            {guestToolKeys.filter(key => key !== plan.source.tool).map(key =>
              <a key={key} href={planHref(plan.project, key)}>{guestTools[key]}</a>)}
          </nav>
        </>}
      </div>
    </main>
  </div>;
}
