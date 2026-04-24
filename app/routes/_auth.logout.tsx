import type { ActionFunctionArgs } from "@remix-run/node";
import { destroyUserSession } from "@/features/auth/infrastructure/session.server";

export async function action({ request }: ActionFunctionArgs) {
  return destroyUserSession(request);
}
