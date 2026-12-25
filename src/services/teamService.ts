import { isDemoMode } from "@/config/appConfig";
import { demoTeam } from "@/data/demoData/handlers";
import type { TeamMember, TeamMemberInput } from "@/types/team";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

export const teamService = {
  list: (): Promise<TeamMember[]> => (isDemoMode() ? demoTeam.list() : api.call<TeamMember[]>(e.team.list)),
  create: (input: TeamMemberInput): Promise<TeamMember> =>
    isDemoMode() ? demoTeam.create(input) : api.call<TeamMember>(e.team.create, { body: input }),
  update: (id: string, patch: Partial<TeamMemberInput>): Promise<TeamMember> =>
    isDemoMode() ? demoTeam.update(id, patch) : api.call<TeamMember>(e.team.update, { params: { id }, body: patch }),
};
