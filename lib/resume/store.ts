"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { PROFILE_KEY, defaultProfile, normalizeProfile, parseStoredProfile, type Profile } from "./profile";
import { FREE_RESUME_LIMIT } from "./limits";
import { isTemplateKey } from "./templates";
import type { TemplateKey } from "./types";

export const TEMPLATE_KEY = "careercraft-template";
export const SAVED_RESUMES_KEY = "careercraft-saved-resumes";
export const ATS_CHECKS_KEY = "careercraft-ats-checks";
const CHANGE_EVENT = "careercraft-storage-change";
const STORAGE_OWNER_KEY = "careercraft-storage-owner";
const LEGACY_KEYS = [PROFILE_KEY, TEMPLATE_KEY, SAVED_RESUMES_KEY, ATS_CHECKS_KEY];

export type UserStorageIdentity = { userId: string; name: string; email: string; isPro: boolean };
export type SavedResume = {
  id: string;
  title: string;
  template: TemplateKey;
  profile: Profile;
  targetRole: string;
  createdAt: string;
  updatedAt: string;
};
export type SavedAtsCheck = {
  id: string;
  score: number;
  createdAt: string;
};

export const UserStorageContext = createContext<UserStorageIdentity>({
  userId: "anonymous",
  name: "",
  email: "",
  isPro: false,
});

export const scopedStorageKey = (userId: string, key: string) => `${key}:${userId}`;

export type StorageWriteResult =
  | { saved: true }
  | { saved: false; reason: "quota" | "unavailable" | "limit" };

export function prepareUserStorage(userId: string) {
  try {
    const owner = window.localStorage.getItem(STORAGE_OWNER_KEY);
    if (owner === null) {
      for (const key of LEGACY_KEYS) {
        const value = window.localStorage.getItem(key);
        if (value !== null) {
          window.localStorage.setItem(scopedStorageKey(userId, key), value);
          window.localStorage.removeItem(key);
        }
      }
      window.localStorage.setItem(STORAGE_OWNER_KEY, userId);
    }
    const unsignedTemplate = window.localStorage.getItem(scopedStorageKey("anonymous", TEMPLATE_KEY));
    if (unsignedTemplate !== null) {
      const userTemplateKey = scopedStorageKey(userId, TEMPLATE_KEY);
      if (window.localStorage.getItem(userTemplateKey) === null) {
        window.localStorage.setItem(userTemplateKey, unsignedTemplate);
      }
      window.localStorage.removeItem(scopedStorageKey("anonymous", TEMPLATE_KEY));
    }
    const legacyTemplate = window.localStorage.getItem(TEMPLATE_KEY);
    if (legacyTemplate !== null) {
      const userTemplateKey = scopedStorageKey(userId, TEMPLATE_KEY);
      if (window.localStorage.getItem(userTemplateKey) === null) {
        window.localStorage.setItem(userTemplateKey, legacyTemplate);
      }
      window.localStorage.removeItem(TEMPLATE_KEY);
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage may be unavailable in private browsing; normal writes report failure.
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function read(key: string, userId: string): string | null {
  try {
    return window.localStorage.getItem(scopedStorageKey(userId, key));
  } catch {
    return null; // storage blocked (private mode, etc.)
  }
}

function writeStorageResult(key: string, value: string, userId: string): StorageWriteResult {
  try {
    window.localStorage.setItem(scopedStorageKey(userId, key), value);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return { saved: true };
  } catch (error) {
    const errorName =
      typeof error === "object" && error !== null && "name" in error && typeof error.name === "string"
        ? error.name
        : "";
    return {
      saved: false,
      reason:
        errorName === "QuotaExceededError" || errorName === "NS_ERROR_DOM_QUOTA_REACHED"
          ? "quota"
          : "unavailable",
    };
  }
}

export function writeStorage(key: string, value: string, userId: string): boolean {
  return writeStorageResult(key, value, userId).saved;
}

function parseSavedResumes(raw: string | null, userId: string): SavedResume[] {
  if (!raw) return [];
  const sharedProfilePhoto = parseStoredProfile(read(PROFILE_KEY, userId)).photo;
  try {
    const records: unknown = JSON.parse(raw);
    if (!Array.isArray(records)) return [];
    return records.flatMap((value): SavedResume[] => {
      if (typeof value !== "object" || value === null) return [];
      const record = value as Record<string, unknown>;
      if (
        typeof record.id !== "string" ||
        typeof record.title !== "string" ||
        !isTemplateKey(record.template) ||
        typeof record.profile !== "object" ||
        record.profile === null ||
        typeof record.targetRole !== "string" ||
        typeof record.createdAt !== "string" ||
        typeof record.updatedAt !== "string"
      ) {
        return [];
      }
      const profile = normalizeProfile(record.profile);
      return [{
        id: record.id,
        title: record.title,
        template: record.template,
        profile: {
          ...profile,
          photo: profile.photo || sharedProfilePhoto,
        },
        targetRole: record.targetRole,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      }];
    });
  } catch {
    return [];
  }
}

function serializeSavedResumes(resumes: SavedResume[], userId: string): string {
  const sharedProfilePhoto = parseStoredProfile(read(PROFILE_KEY, userId)).photo;
  return JSON.stringify(resumes.map((resume) => ({
    ...resume,
    profile: {
      ...resume.profile,
      photo: resume.profile.photo === sharedProfilePhoto ? "" : resume.profile.photo,
    },
  })));
}

export function saveStoredResume(resume: SavedResume, userId: string, isPro: boolean): StorageWriteResult {
  const resumes = parseSavedResumes(read(SAVED_RESUMES_KEY, userId), userId);
  const isNewResume = !resumes.some((item) => item.id === resume.id);
  if (!isPro && isNewResume && resumes.length >= FREE_RESUME_LIMIT) {
    return { saved: false, reason: "limit" };
  }
  return writeStorageResult(
    SAVED_RESUMES_KEY,
    serializeSavedResumes([resume, ...resumes.filter((item) => item.id !== resume.id)], userId),
    userId,
  );
}

export function deleteStoredResume(id: string, userId: string): boolean {
  const resumes = parseSavedResumes(read(SAVED_RESUMES_KEY, userId), userId);
  if (!resumes.some((resume) => resume.id === id)) return false;
  return writeStorage(
    SAVED_RESUMES_KEY,
    serializeSavedResumes(resumes.filter((resume) => resume.id !== id), userId),
    userId,
  );
}

function parseSavedAtsChecks(raw: string | null): SavedAtsCheck[] {
  if (!raw) return [];
  try {
    const records: unknown = JSON.parse(raw);
    if (!Array.isArray(records)) return [];
    return records.flatMap((value): SavedAtsCheck[] => {
      if (typeof value !== "object" || value === null) return [];
      const record = value as Record<string, unknown>;
      if (
        typeof record.id !== "string" ||
        typeof record.score !== "number" ||
        !Number.isInteger(record.score) ||
        record.score < 0 ||
        record.score > 100 ||
        typeof record.createdAt !== "string"
      ) {
        return [];
      }
      return [{ id: record.id, score: record.score, createdAt: record.createdAt }];
    });
  } catch {
    return [];
  }
}

export function saveStoredAtsCheck(check: SavedAtsCheck, userId: string): boolean {
  if (!Number.isInteger(check.score) || check.score < 0 || check.score > 100) return false;
  const checks = parseSavedAtsChecks(read(ATS_CHECKS_KEY, userId));
  return writeStorage(ATS_CHECKS_KEY, JSON.stringify([check, ...checks]), userId);
}

export function useStoredAtsChecks(): { checks: SavedAtsCheck[]; ready: boolean } {
  const { userId } = useContext(UserStorageContext);
  const raw = useSyncExternalStore(
    subscribe,
    () => read(ATS_CHECKS_KEY, userId) ?? "[]",
    () => null,
  );
  const checks = useMemo(() => parseSavedAtsChecks(raw), [raw]);
  return { checks, ready: raw !== null };
}

export function useStoredResumes(): { resumes: SavedResume[]; ready: boolean } {
  const { userId } = useContext(UserStorageContext);
  const raw = useSyncExternalStore(
    subscribe,
    () => read(SAVED_RESUMES_KEY, userId) ?? "[]",
    () => null,
  );
  const resumes = useMemo(() => parseSavedResumes(raw, userId), [raw, userId]);
  return { resumes, ready: raw !== null };
}

/**
 * Reads the stored profile without causing hydration mismatches: the server
 * and first client render use the default profile, then React swaps in the
 * stored value. The snapshot is the raw string, so it is referentially stable.
 */
export function useStoredProfile(): Profile {
  const identity = useContext(UserStorageContext);
  const raw = useSyncExternalStore(subscribe, () => read(PROFILE_KEY, identity.userId), () => null);
  const initialProfile = useMemo(
    () => ({
      ...defaultProfile,
      name: identity.name || defaultProfile.name,
      email: identity.email || defaultProfile.email,
    }),
    [identity.email, identity.name],
  );
  return useMemo(() => (raw === null ? initialProfile : parseStoredProfile(raw)), [initialProfile, raw]);
}

export function useStoredTemplate(): TemplateKey {
  const { userId } = useContext(UserStorageContext);
  const raw = useSyncExternalStore(subscribe, () => read(TEMPLATE_KEY, userId), () => null);
  return isTemplateKey(raw) ? raw : "modern";
}

export function useUserStorageId() {
  return useContext(UserStorageContext).userId;
}

export function useUserPlan() {
  return useContext(UserStorageContext).isPro;
}
