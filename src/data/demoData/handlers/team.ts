import type { TeamMember, TeamMemberInput } from "@/types/team";
import { clone, delay, getDb, nextId, persist, type DemoDb, type SeedTeamMember } from "../db";
import { notFound } from "./shared";

function withStats(db: DemoDb, member: SeedTeamMember): TeamMember {
  const leads = db.leads.filter((l) => l.assignedToId === member.id);
  const qualified = leads.filter((l) => ["qualified", "site_visit_scheduled", "negotiation", "converted"].includes(l.status)).length;
  const converted = leads.filter((l) => l.status === "converted").length;
  const calls = db.calls.filter((c) => c.agentId === member.id && c.status === "completed").length;
  const performance = leads.length === 0 ? 0 : Math.min(100, Math.round((qualified / leads.length) * 60 + (converted / leads.length) * 120 + Math.min(calls, 12) * 2));
  return { ...member, assignedLeads: leads.length, callsCompleted: calls, qualifiedLeads: qualified, convertedLeads: converted, performance };
}

export const demoTeam = {
  async list(): Promise<TeamMember[]> {
    await delay();
    const db = getDb();
    return clone(db.team.map((m) => withStats(db, m)));
  },
  async create(input: TeamMemberInput): Promise<TeamMember> {
    await delay(350);
    const db = getDb();
    const member: SeedTeamMember = { ...input, id: nextId("TM").toLowerCase(), joinedAt: new Date().toISOString() };
    db.team.push(member);
    persist();
    return clone(withStats(db, member));
  },
  async update(id: string, patch: Partial<TeamMemberInput>): Promise<TeamMember> {
    await delay(300);
    const db = getDb();
    const member = db.team.find((m) => m.id === id) ?? notFound("Team member");
    Object.assign(member, patch);
    persist();
    return clone(withStats(db, member));
  },
};
