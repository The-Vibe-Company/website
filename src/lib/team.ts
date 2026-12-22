/**
 * The team page (/fr/equipe, /en/team). The careers come from the CVs we send
 * with our tenders; the copy lives under `team` in the message files. Only
 * what a CV shows is here: no client, no result, no contact detail beyond the
 * LinkedIn profiles already public on the site. Same order as on the CVs.
 */

export const TEAM_MEMBERS = [
  { key: "stan", name: "Stanislas Girard", linkedin: "https://www.linkedin.com/in/stan-girard/" },
  { key: "antoine", name: "Antoine Dewez", linkedin: "https://www.linkedin.com/in/antoine-dewez-367774157" },
  { key: "victor", name: "Victor Nivault", linkedin: "https://www.linkedin.com/in/victor-nivault-698a77217" },
  { key: "baptiste", name: "Baptiste Ofcard", linkedin: undefined },
] as const;

export type TeamMemberKey = (typeof TEAM_MEMBERS)[number]["key"];

/** The square portrait: small for avatars, `portrait` for the page itself. */
export const teamAvatar = (key: TeamMemberKey) => `/images/team/${key}.webp`;
export const teamPortrait = (key: TeamMemberKey) => `/images/team/${key}-portrait.webp`;
