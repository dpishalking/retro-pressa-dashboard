export type AccessLevel = "admin" | "rop" | "mop" | "partner";

/** auto = 3-day internship then 5-day trial until ROP approves. Missing on old users = regular. */
export type MopPayTrack = "auto" | "internship" | "trial" | "regular";

export type AppUser = {
  id: string;
  login: string;
  passwordHash: string;
  name: string;
  accessLevel: AccessLevel;
  /** Bitrix user id (ASSIGNED_BY_ID). Links mop login to CRM stats. */
  bitrixUserId: string | null;
  mopPayTrack: MopPayTrack | null;
  internshipStartedOn: string | null;
  approvedAt: string | null;
  /** Self-registration waiting for ROP/admin approval. */
  registrationPending: boolean;
  /** Self-registration declined; login is blocked until they register again or ROP deletes the row. */
  registrationRejected: boolean;
  active: boolean;
  /**
   * Quiz onboarding gate. Only self-registered managers created after the quiz launch get `true`;
   * missing/false = old user, never gated.
   */
  onboardingRequired?: boolean;
  /** Set when a ROP/admin approves the final test. Unlocks the rest of the cabinet. */
  onboardingPassedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppUserPublic = Omit<AppUser, "passwordHash">;

export type SessionUser = {
  id: string;
  login: string;
  name: string;
  accessLevel: AccessLevel;
  /** 1 = must finish the quiz onboarding first (signed into the session cookie). */
  ob?: 1;
};

export type UsersCatalog = {
  version: 1;
  users: AppUser[];
  updatedAt: string;
};
