import { requireAdminRole } from "./roleAuth.js";

export function requireAdmin(req, res, next) {
  return requireAdminRole(req, res, next);
}
