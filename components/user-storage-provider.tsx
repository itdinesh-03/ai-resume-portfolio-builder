"use client";

import { useEffect, type ReactNode } from "react";
import { prepareUserStorage, UserStorageContext, type UserStorageIdentity } from "@/lib/resume/store";

export function UserStorageProvider({ identity, children }: { identity: UserStorageIdentity; children: ReactNode }) {
  useEffect(() => {
    prepareUserStorage(identity.userId);
  }, [identity.userId]);

  return <UserStorageContext.Provider value={identity}>{children}</UserStorageContext.Provider>;
}
