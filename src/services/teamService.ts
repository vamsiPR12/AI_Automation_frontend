import { isDemoMode } from "@/config/appConfig";
import { demoTeam } from "@/data/demoData/handlers";
import type { TeamMember, TeamMemberInput } from "@/types/team";
import { api } from "./api";
import { endpoints as e } from "./endpoints";

interface EmployeeResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: "administrator" | "manager" | "sales_executive";
  active: boolean;
  createdAt: string;
}

function toTeamMember(employee: EmployeeResponse): TeamMember {
  return {
    id: employee.id,
    name: employee.fullName,
    email: employee.email,
    phone: employee.phone ?? "",
    role: employee.role,
    active: employee.active,
    joinedAt: employee.createdAt,
    permissions: [],
    assignedLeads: 0,
    callsCompleted: 0,
    qualifiedLeads: 0,
    convertedLeads: 0,
    performance: 0,
  };
}

export const teamService = {
  async list(): Promise<TeamMember[]> {
    if (isDemoMode()) return demoTeam.list();
    const employees = await api.call<EmployeeResponse[]>(e.team.list);
    return employees.map(toTeamMember);
  },

  async create(input: TeamMemberInput & { password: string }): Promise<TeamMember> {
    if (isDemoMode()) return demoTeam.create(input);
    const employee = await api.call<EmployeeResponse>(e.team.create, {
      body: {
        fullName: input.name,
        email: input.email,
        phone: input.phone,
        password: input.password,
        role: input.role,
      },
    });
    return toTeamMember(employee);
  },

  async update(id: string, patch: Partial<TeamMemberInput>): Promise<TeamMember> {
    if (isDemoMode()) return demoTeam.update(id, patch);

    let employee: EmployeeResponse | undefined;
    const body: Record<string, unknown> = {};
    if (patch.name !== undefined) body.fullName = patch.name;
    if (patch.email !== undefined) body.email = patch.email;
    if (patch.phone !== undefined) body.phone = patch.phone;
    if (patch.role !== undefined) body.role = patch.role;
    if (patch.password) body.password = patch.password;

    if (Object.keys(body).length > 0) {
      employee = await api.call<EmployeeResponse>(e.team.update, { params: { id }, body });
    }
    if (patch.active !== undefined) {
      employee = await api.call<EmployeeResponse>(e.team.status, {
        params: { id },
        body: { active: patch.active },
      });
    }
    if (!employee) throw new Error("No employee changes were provided.");
    return toTeamMember(employee);
  },
};
