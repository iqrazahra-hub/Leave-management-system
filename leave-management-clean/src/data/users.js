
import { api } from "../lib/api.js";

export const ROLE_LABEL = { employee: "Employee", manager: "Manager", admin: "Admin" };
export const STATUS_LABEL = { active: "Active", deactivated: "Deactivated" };

// Backend role/status words -> ours, and back.
export const toApiRole = (r) => r.toUpperCase();
export function normalize(e, user = null) {
  if (!e) return { id: user?.id, userId: user?.id, name: user?.email ?? "", email: user?.email ?? "", role: (user?.role || "EMPLOYEE").toLowerCase(), status: "active", department: "—", designation: "", employeeId: "", joined: "", phone: "", managerId: null, managerName: "—", mustChangePassword: !!user?.mustChangePassword };
  return {
    id: e.id, userId: e.userId, name: e.name, email: e.email, role: (user?.role || e.role).toLowerCase(),
    status: e.status === "ACTIVE" ? "active" : "deactivated",
    department: e.department?.name ?? "No department", departmentId: e.departmentId ?? "",
    designation: e.designation ?? "", employeeId: e.employeeCode, joined: e.joinDate ?? "", phone: e.phone ?? "",
    managerId: e.reportingManagerId ?? null, managerName: e.reportingManager?.name ?? "—",
    mustChangePassword: user ? !!user.mustChangePassword : !!e.mustChangePassword, lastLoginAt: e.lastLoginAt,
  };
}

// ---- employees (Admin only on the backend) ----
export async function listEmployees(filters = {}) {
  const out = [];
  for (let page = 1; page <= 20; page++) { // fetch every page (100 at a time)
    const q = new URLSearchParams({ page, limit: 100, sortBy: "name", sortOrder: "asc", ...filters });
    const d = await api.get(`/employees?${q}`);
    out.push(...d.items.map((e) => normalize(e)));
    if (page >= d.pagination.totalPages) break;
  }
  return out;
}
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined));
export const createEmployee = (f) => api.post("/employees", clean({
  name: f.name.trim(), email: f.email.trim().toLowerCase(), role: toApiRole(f.role), phone: f.phone?.trim(), designation: f.designation?.trim(),
  departmentId: f.departmentId, reportingManagerId: f.managerId, joinDate: f.joinDate, temporaryPassword: f.temporaryPassword,
})).then((d) => normalize(d.employee));
export const updateEmployee = (id, f, current) => api.patch(`/employees/${id}`, {
  ...(f.email && f.email.trim().toLowerCase() !== current.email ? { email: f.email.trim().toLowerCase() } : {}),
  name: f.name.trim(), role: toApiRole(f.role), phone: f.phone?.trim() || null, designation: f.designation?.trim() || null,
  departmentId: f.departmentId || null, reportingManagerId: f.managerId || null, joinDate: f.joinDate || null,
}).then((d) => normalize(d.employee));
export const setEmployeeStatus = (id, status) => api.patch(`/employees/${id}/status`, { status: status === "active" ? "ACTIVE" : "INACTIVE" });
export const resetEmployeePassword = (id, temporaryPassword) => api.post(`/employees/${id}/reset-password`, { temporaryPassword });

export const listDepartments = () => api.get("/departments").then((d) => d.departments);
export const createDepartment = (f) => api.post("/departments", { name: f.name.trim(), ...(f.description?.trim() ? { description: f.description.trim() } : {}) });
export const updateDepartment = (id, f) => api.patch(`/departments/${id}`, { name: f.name.trim(), description: f.description?.trim() || null });
export const deleteDepartment = (id) => api.del(`/departments/${id}`);

export const eligibleManagers = (people, exceptId) => people.filter((u) => u.role === "manager" && u.status === "active" && u.id !== exceptId);
export const needsManager = (role) => role !== "admin"; // Admins cannot have a reporting manager

export function passwordProblem(pw) {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Include at least one letter and one number.";
  return "";
}
export function generatePassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(bytes, (n) => chars[n % chars.length]).join("") + "a7";
}
