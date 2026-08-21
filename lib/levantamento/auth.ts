import { verifyToken } from "@/lib/verify-token";

export async function requireAdmin() {
  const user = await verifyToken();
  return user?.role === "admin" ? user : null;
}
