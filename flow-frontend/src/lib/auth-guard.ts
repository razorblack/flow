import { isAuthenticated } from "@/lib/api";

export function requireAuth() {
  if (!isAuthenticated()) {
    throw new Error("UNAUTHORIZED");
  }
}
