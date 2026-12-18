/**
 * The Professional plan for travel planners (key 'planner'), its /pro sales page and the /planners directory.
 * Tabled for now (Mark, 2026-12-18): with this off, nobody can find it. The footer and account menu links,
 * the Professional lines on /pricing, Plan & billing and Travel credits, the Find a travel planner links,
 * the help map (so Ask AI and Help & support don't mention it) and the sitemap all leave it out, and /pro
 * and /planners send anyone not already on the plan elsewhere. People already on the plan keep every
 * planner tool, profile and client link exactly as before. Set this back to true to bring it all back.
 *
 * No imports on purpose: api/ functions and scripts read it too.
 */
export const PRO_VISIBLE = false;

/**
 * The Clients tab on trip pages. Off for now (Mark, 2026-12-14) so trips look the way an ordinary traveller
 * sees them. The clients feature itself (/clients, client links) is untouched.
 *
 * Both of these are only the defaults now: Admin → Status → Switches overrides them for everyone without a
 * release (site_settings in admin-tools.sql, read through src/lib/site-settings.ts).
 */
export const CLIENTS_ON_TRIPS = false;
