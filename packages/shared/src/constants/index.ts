export const DRINK_PREFERENCES=["Wine","Beer","Cocktails","Whiskey","Non-alcoholic"];
export const INTERESTS=["Music","Travel","Sports","Food","Gaming","Art","Fitness","Books","Dancing"];
export const LANGUAGES=["English","Swahili","French","Spanish","German","Arabic"];
export const GENDERS=["woman","man","nonbinary","other"];
export const DEFAULT_MIN_DRINKING_AGE:Record<string,number>={US:21,GB:18,KE:18,DE:16,FR:18,CA:19,AU:18,JP:20,IN:21,ZA:18,NG:18,BR:18,MX:18};
export const DEFAULT_FALLBACK_AGE=21;
export const FREE_PLAN={dailySwipes:30,maxRadiusKm:10};
export const PREMIUM_PLAN={dailySwipes:Infinity,maxRadiusKm:15};
export const ROLES: Record<string, string[]> = {
  user: ["app:*"],
  moderator: [
    "app:*",
    "admin:reports:*",
    "admin:verification:*",
    "admin:users:read",
    "admin:users:suspend",
  ],
  admin: [
    "app:*",
    "admin:*",
    "admin:users:read",
    "admin:users:write",
    "admin:users:create",
    "admin:users:delete",
    "admin:users:suspend",
  ],
  super_admin: ["app:*", "admin:*", "admin:admins:*", "admin:settings:*", "admin:payments:*"],
};
