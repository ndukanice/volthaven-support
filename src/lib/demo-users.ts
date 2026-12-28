// Sample customers a visitor can "sign in" as. This is a demo, not security:
// there is no password. Only these invented accounts can ever be chosen.
export const DEMO_USERS = {
  ada: { name: "Ada Okafor", email: "ada.okafor@example.com" },
  tunde: { name: "Tunde Bakare", email: "tunde.bakare@example.com" },
  chidi: { name: "Chidi Nwosu", email: "chidi.nwosu@example.com" },
} as const;

export type DemoUserId = keyof typeof DEMO_USERS;
export const DEMO_USER_IDS = Object.keys(DEMO_USERS) as [DemoUserId, ...DemoUserId[]];
