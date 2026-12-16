import type { CrewStatus, CrewTask } from "./crew-workspace-types";

export type CrewPlanScope = "all" | "mine" | "unassigned" | { memberId: string };

function pendingAssignment(task: CrewTask) {
  return !task.assigneeId && task.status !== "DONE";
}

/** A local projection of a live board. Never sort or edit the server snapshot itself. */
export function crewPlan(tasks: readonly CrewTask[], actorId: string | null, scope: CrewPlanScope, status: CrewStatus | "all") {
  const personalId = typeof scope === "object" ? scope.memberId : actorId;
  const scoped = tasks.filter(task => {
    if (scope === "all") return true;
    if (scope === "unassigned") return pendingAssignment(task);
    return Boolean(personalId && task.assigneeId === personalId);
  });
  const visible = scoped.filter(task => status === "all" || task.status === status)
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
  return {
    visible,
    // These are times within the couple's run sheet, not times in this device's zone.
    next: visible.find(task => task.status !== "DONE"),
    count: scoped.length,
    done: scoped.filter(task => task.status === "DONE").length,
    needsOwner: tasks.filter(pendingAssignment).length,
  };
}
