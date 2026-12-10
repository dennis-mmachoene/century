import "server-only";
import { cache } from "react";
import { requireUser } from "./session";

/**
 * `requireUser`, cached for one request. The layout and the page can both
 * ask for the user without reading the session or database twice.
 */
export const getCurrentUser = cache(requireUser);
