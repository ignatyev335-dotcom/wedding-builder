export type CrewMemberRole = "ORGANIZER" | "MEMBER";
export type CrewRole = "OWNER" | CrewMemberRole;
export type CrewStatus = "TODO" | "DOING" | "DONE";
export type CrewProfile = { jobTitle: string; responsibility: string };
export type CrewMember = CrewProfile & { id: string; name: string; role: CrewMemberRole };
export type CrewMemberDetails = CrewMember & { expiresAt: string; revokedAt: string | null; createdAt: string };
export type CrewComment = { id: string; author: string; body: string; createdAt: string };
export type CrewTask = {
  id: string;
  time: string;
  description: string;
  contactPerson: string;
  assigneeId: string | null;
  status: CrewStatus;
  comments: CrewComment[];
};
export type CrewBoard = {
  role: CrewRole;
  memberId: string | null;
  name: string;
  projectName: string;
  tasks: CrewTask[];
  members: CrewMember[];
  revision: number;
};
export type CrewMutation = {
  action: "create" | "edit" | "delete" | "status" | "comment";
  taskId?: string;
  time?: string;
  description?: string;
  contactPerson?: string;
  assigneeId?: string | null;
  status?: CrewStatus;
  body?: string;
};
export const crewStatusLabels: Record<CrewStatus, string> = {
  TODO: "К выполнению", DOING: "В работе", DONE: "Готово",
};
export const crewRoleLabels: Record<CrewRole, string> = {
  OWNER: "Владелец", ORGANIZER: "Организатор", MEMBER: "Участник",
};
