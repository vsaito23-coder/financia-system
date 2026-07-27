export const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: "Superadmin (Evolui)",
  EVOLUI_ADMIN: "Admin (Evolui)",
  EVOLUI_ANALYST: "Analista (Evolui)",
  OFFICE_MANAGER: "Gestor do escritório (cliente)",
  PARTNER_DIRECTOR: "Sócio-diretor (cliente)",
  VIEWER: "Visualização (cliente)",
};

/** Papéis que exigem vínculo por tenant (UserTenant) — só SUPERADMIN enxerga tudo sem vínculo. */
export const ROLES_REQUIRING_TENANT: string[] = [
  "EVOLUI_ADMIN",
  "EVOLUI_ANALYST",
  "OFFICE_MANAGER",
  "PARTNER_DIRECTOR",
  "VIEWER",
];
