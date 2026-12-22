"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { calculateProfileStrength, isValidProfilePhoto, parseEntries, parseSkills, PROFILE_KEY, type Profile } from "@/lib/resume/profile";
import { syncCareerProfile } from "@/lib/adzuna-jobs/client";
import { useStoredProfile, useUserStorageId, writeStorage } from "@/lib/resume/store";

type EntryKey = "experience" | "projects" | "education";
type AiEntryKey = "experience" | "projects";
type AiTarget = { field: "summary" } | { field: AiEntryKey; index: number };
type EditableEntry = { heading: string; details: string };

const isAiEntryKey = (key: EntryKey): key is AiEntryKey =>
  key === "experience" || key === "projects";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const personalFields: [keyof Profile, string][] = [
  ["name", "Full name"], ["headline", "Professional headline"], ["location", "Location"], ["email", "Email"],
  ["phone", "Phone"], ["website", "Website"], ["linkedin", "LinkedIn"], ["github", "GitHub"],
];

const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

const entrySections: { key: EntryKey; label: string; addLabel: string; titlePlaceholder: string; detailsLabel: string }[] = [
  { key: "experience", label: "Experience", addLabel: "Add experience", titlePlaceholder: "Job title, company, dates", detailsLabel: "Responsibilities and achievements" },
  { key: "projects", label: "Projects", addLabel: "Add project", titlePlaceholder: "Project title", detailsLabel: "Project description" },
  { key: "education", label: "Education", addLabel: "Add education", titlePlaceholder: "Degree, institution, dates", detailsLabel: "Additional details" },
];

const toEditableEntries = (value: string): EditableEntry[] =>
  parseEntries(value).map(({ heading, lines }) => ({ heading, details: lines.join("\n") }));

const serializeEntries = (entries: EditableEntry[]) =>
  entries
    .map(({ heading, details }) => {
      const title = heading.trim();
      if (!title) return "";
      return [title, ...details.split("\n").map((line) => line.trim()).filter(Boolean)].join("\n");
    })
    .filter(Boolean)
    .join("\n\n");

export default function ProfilePage() {
  const stored = useStoredProfile();
  const userId = useUserStorageId();
  const [draft, setDraft] = useState<Profile | null>(null);
  const [entryDraft, setEntryDraft] = useState<Partial<Record<EntryKey, EditableEntry[]>>>({});
  const [status, setStatus] = useState<"" | "saved" | "error" | "sync-error">("");
  const [photoError, setPhotoError] = useState("");
  const [aiBusyTarget, setAiBusyTarget] = useState<AiTarget | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{ target: AiTarget; text: string } | null>(null);
  const [aiError, setAiError] = useState("");
  const [aiErrorTarget, setAiErrorTarget] = useState<AiTarget | null>(null);
  const profile = draft ?? stored;

  const update = (key: keyof Profile, value: string) => {
    setDraft({ ...profile, [key]: value });
    if (key === "summary" || key === "headline") {
      setAiSuggestion(null);
      setAiError("");
      setAiErrorTarget(null);
    }
  };
  const uploadPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      setPhotoError("Choose an image smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string" || !isValidProfilePhoto(reader.result)) {
        setPhotoError("Could not read this image. Please choose another file.");
        return;
      }
      update("photo", reader.result);
      setPhotoError("");
    };
    reader.onerror = () => setPhotoError("Could not read this image. Please choose another file.");
    reader.readAsDataURL(file);
  };
  const updateEntries = (key: EntryKey, entries: EditableEntry[]) => {
    setEntryDraft((current) => ({ ...current, [key]: entries }));
    setDraft({ ...profile, [key]: serializeEntries(entries) });
    setAiSuggestion(null);
    setAiError("");
    setAiErrorTarget(null);
  };

  const requestAiSuggestion = async (target: AiTarget, text: string) => {
    setAiBusyTarget(target);
    setAiSuggestion(null);
    setAiError("");
    setAiErrorTarget(null);
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          field: target.field,
          text,
          targetRole: profile.headline,
          jobDescription: "",
        }),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The AI service returned an invalid response.");
      }
      if (!response.ok) {
        const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `AI request failed (${response.status}).`;
        throw new Error(message);
      }
      if (!isRecord(payload) || typeof payload.suggestion !== "string" || !payload.suggestion.trim()) {
        throw new Error("The AI service did not return a usable suggestion.");
      }
      setAiSuggestion({ target, text: payload.suggestion });
    } catch (error) {
      setAiError(
        error instanceof TypeError
          ? "Could not reach the AI service. Check your connection and try again."
          : error instanceof Error
            ? error.message
            : "Could not generate an AI suggestion.",
      );
      setAiErrorTarget(target);
    } finally {
      setAiBusyTarget(null);
    }
  };

  const save = async () => {
    const updatedProfile = { ...profile };
    for (const section of entrySections) {
      const entries = entryDraft[section.key];
      if (entries) updatedProfile[section.key] = serializeEntries(entries);
    }
    const ok = writeStorage(PROFILE_KEY, JSON.stringify(updatedProfile), userId);
    setDraft(null);
    setEntryDraft({});
    if (!ok) {
      setStatus("error");
    } else {
      setStatus("saved");
      const syncResult = await syncCareerProfile(updatedProfile);
      if (!syncResult.synced) setStatus("sync-error");
    }
    setTimeout(() => setStatus(""), 2200);
  };

  const strength = calculateProfileStrength(profile);
  const hasNumbers = /\d{2,}%|\d+\+|\$\d|\d+x\b/.test(profile.experience);
  const skillCount = parseSkills(profile.skills).length;

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-8">
      <div className="flex items-center justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Master profile</p><h1 className="mt-1 text-3xl font-black">Career profile</h1></div>
        <div className="flex items-center gap-3">
          {status === "error" && <span role="alert" className="text-xs font-bold text-[#b3402f]">Could not save (browser storage unavailable)</span>}
          {status === "sync-error" && <span role="alert" className="text-xs font-bold text-[#b3402f]">Saved, but job matching could not sync.</span>}
          <button onClick={save} className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white">{status === "saved" ? "Saved" : "Save profile"}</button>
        </div>
      </div>
      <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_260px]">
        <div className="space-y-5">
          <section className="rounded-xl border border-[#e1e6e0] bg-white p-5">
            <h2 className="mb-4 font-black">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {personalFields.map(([key, label]) => (
                <label key={key} className="text-xs font-bold text-[#68746d]">{label}
                  <input value={profile[key]} onChange={(event) => update(key, event.target.value)} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2f7958]" />
                </label>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              {profile.photo ? (
                <Image src={profile.photo} alt="Profile photo preview" width={80} height={80} unoptimized className="size-20 rounded-full border border-[#dfe5df] object-cover" />
              ) : (
                <div className="flex size-20 items-center justify-center rounded-full border border-dashed border-[#cbd9ce] text-xs text-[#879087]">No photo</div>
              )}
              <div>
                <label className="block text-xs font-bold text-[#68746d]">Profile photo
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadPhoto} className="mt-2 block max-w-full text-xs font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-[#edf4ef] file:px-3 file:py-2 file:font-bold file:text-[#215c43]" />
                </label>
                <p className="mt-1 text-[11px] text-[#879087]">JPG, PNG, or WebP; up to 2 MB. Included in resume exports.</p>
                {profile.photo && <button type="button" onClick={() => { update("photo", ""); setPhotoError(""); }} className="mt-2 text-xs font-bold text-[#9b5145] hover:underline">Remove photo</button>}
                {photoError && <p role="alert" className="mt-2 text-xs text-[#b3402f]">{photoError}</p>}
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-[#e1e6e0] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-black">Summary</h2>
              <button
                type="button"
                onClick={() => requestAiSuggestion({ field: "summary" }, profile.summary)}
                disabled={!profile.summary.trim() || aiBusyTarget !== null}
                className="rounded-md border border-[#dce3dc] px-2 py-1 text-[11px] font-bold text-[#215c43] disabled:opacity-50"
              >
                {aiBusyTarget?.field === "summary" ? "Generating..." : "Suggest rewrite"}
              </button>
            </div>
            <p className="mt-1 text-xs leading-5 text-[#879087]">Aim for 2–3 concise lines. Avoid first-person pronouns and include only claims you can support.</p>
            <textarea
              rows={3}
              value={profile.summary}
              onChange={(event) => update("summary", event.target.value)}
              disabled={aiBusyTarget?.field === "summary"}
              className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-3 text-sm leading-6 outline-none focus:border-[#2f7958] disabled:bg-[#f5f7f4] disabled:text-[#929b94]"
            />
            {aiSuggestion?.target.field === "summary" && (
              <div className="mt-3 rounded-lg border border-[#dce3dc] bg-[#f7f9f6] p-3">
                <p className="text-[11px] font-black uppercase tracking-wide text-[#68746d]">
                  AI suggestion — review before applying
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs font-normal leading-5 text-[#39463e]">
                  {aiSuggestion.text}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => update("summary", aiSuggestion.text)}
                    className="rounded-md bg-[#215c43] px-2.5 py-1.5 text-[11px] font-bold text-white"
                  >
                    Apply suggestion
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiSuggestion(null)}
                    className="rounded-md border border-[#dce3dc] px-2.5 py-1.5 text-[11px] font-bold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
            {aiErrorTarget?.field === "summary" && aiError && (
              <p role="alert" className="mt-3 text-xs font-semibold text-red-700">{aiError}</p>
            )}
          </section>
          <section className="rounded-xl border border-[#e1e6e0] bg-white p-5">
            <h2 className="mb-1 font-black">Skills</h2>
            <p className="mb-3 text-xs text-[#879087]">Separate with commas or line breaks. Duplicate skills appear only once.</p>
            <textarea rows={3} value={profile.skills} onChange={(event) => update("skills", event.target.value)} className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-3 text-sm leading-6 outline-none focus:border-[#2f7958]" />
            <p className="mt-2 text-xs text-[#68746d]">{skillCount} unique skills detected.</p>
            {skillCount > 25 && (
              <p className="mt-2 text-xs leading-5 text-amber-800">
                ATS guidance recommends prioritizing 8–25 skills relevant to each role. All entered skills remain saved; consider focusing each resume on the most relevant ones.
              </p>
            )}
          </section>
          {entrySections.map(({ key, label, addLabel, titlePlaceholder, detailsLabel }) => {
            const entries = entryDraft[key] ?? toEditableEntries(profile[key]);
            return (
              <section key={key} className="rounded-xl border border-[#e1e6e0] bg-white p-5">
                <h2 className="mb-1 font-black">{label}</h2>
                <p className="mb-3 text-xs text-[#879087]">
                  {key === "experience" ? "Add each role separately with title, company, and dates. Use concise action-led bullets, present tense for current roles, past tense for previous roles, and only true metrics." :
                    key === "projects" ? "Add a title and concise action-led description. Include results or metrics only when you can support them." :
                      "Add each qualification separately."}
                </p>
                <div className="space-y-4">
                  {entries.map((entry, index) => (
                    <div key={`${key}-${index}`} className="rounded-lg border border-[#e8ece7] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <label htmlFor={`${key}-title-${index}`} className="text-xs font-bold text-[#68746d]">
                          {key === "projects" ? "Project title" : key === "experience" ? "Role, company, dates" : "Degree, institution, dates"}
                        </label>
                        <button
                          type="button"
                          onClick={() => updateEntries(key, entries.filter((_, entryIndex) => entryIndex !== index))}
                          disabled={aiBusyTarget !== null}
                          aria-label={`Remove ${label.toLowerCase()} entry ${index + 1}`}
                          title={`Remove ${label.toLowerCase()} entry`}
                          className="-mr-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9b5145] hover:bg-[#fff1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5145] disabled:opacity-50"
                        >
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3" />
                          </svg>
                        </button>
                      </div>
                      <input
                        id={`${key}-title-${index}`}
                        value={entry.heading}
                        onChange={(event) => {
                          const next = [...entries];
                          next[index] = { ...entry, heading: event.target.value };
                          updateEntries(key, next);
                        }}
                        placeholder={titlePlaceholder}
                        className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2f7958]"
                      />
                      <div className="mt-3">
                        <span className="flex items-center justify-between gap-2">
                          <label htmlFor={`${key}-details-${index}`} className="text-xs font-bold text-[#68746d]">
                            {detailsLabel}
                          </label>
                          {isAiEntryKey(key) && (
                            <button
                              type="button"
                              onClick={() => requestAiSuggestion({ field: key, index }, entry.details)}
                              disabled={!entry.details.trim() || aiBusyTarget !== null}
                              className="rounded-md border border-[#dce3dc] px-2 py-1 text-[11px] font-bold text-[#215c43] disabled:opacity-50"
                            >
                              {aiBusyTarget?.field === key && aiBusyTarget.index === index ? "Generating..." : "Suggest rewrite"}
                            </button>
                          )}
                        </span>
                        <textarea
                          id={`${key}-details-${index}`}
                          value={entry.details}
                          onChange={(event) => {
                            const next = [...entries];
                            next[index] = { ...entry, details: event.target.value };
                            updateEntries(key, next);
                          }}
                          disabled={
                            !entry.heading.trim() ||
                            (aiBusyTarget?.field === key && aiBusyTarget.index === index)
                          }
                          rows={key === "projects" ? 3 : 2}
                          placeholder={entry.heading.trim() ? detailsLabel : "Enter a title first"}
                          className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal leading-6 outline-none focus:border-[#2f7958] disabled:bg-[#f5f7f4] disabled:text-[#929b94]"
                        />
                      </div>
                      {isAiEntryKey(key) &&
                        aiSuggestion?.target.field === key &&
                        aiSuggestion.target.index === index && (
                        <div className="mt-3 rounded-lg border border-[#dce3dc] bg-[#f7f9f6] p-3">
                          <p className="text-[11px] font-black uppercase tracking-wide text-[#68746d]">
                            AI suggestion — review before applying
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-xs font-normal leading-5 text-[#39463e]">
                            {aiSuggestion.text}
                          </p>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...entries];
                                next[index] = { ...entry, details: aiSuggestion.text };
                                updateEntries(key, next);
                              }}
                              className="rounded-md bg-[#215c43] px-2.5 py-1.5 text-[11px] font-bold text-white"
                            >
                              Apply suggestion
                            </button>
                            <button
                              type="button"
                              onClick={() => setAiSuggestion(null)}
                              className="rounded-md border border-[#dce3dc] px-2.5 py-1.5 text-[11px] font-bold"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateEntries(key, [...entries, { heading: "", details: "" }])}
                  disabled={aiBusyTarget !== null}
                  className="mt-3 rounded-lg border border-[#cbd9ce] px-3 py-2 text-xs font-bold text-[#215c43] hover:bg-[#edf4ef] disabled:opacity-50"
                >
                  + {addLabel}
                </button>
              </section>
            );
          })}
          <p className="text-[11px] leading-5 text-[#879087]">
            AI suggestions send the selected experience or project description and professional headline to the configured provider. Review suggestions before applying.
          </p>
          {aiErrorTarget?.field !== "summary" && aiError && (
            <p role="alert" className="text-xs font-semibold text-red-700">{aiError}</p>
          )}
        </div>
        <aside className="h-fit rounded-xl border border-[#e1e6e0] bg-white p-5">
          <p className="text-sm font-black">Profile strength</p>
          <div className="mt-4 flex items-end justify-between"><span className="text-3xl font-black text-[#2f7958]">{strength}%</span><span className="text-xs text-[#929b94]">{strength >= 80 ? "Strong" : strength >= 50 ? "Good" : "Getting started"}</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf0ec]"><div className="h-full rounded-full bg-[#2f7958]" style={{ width: `${strength}%` }} /></div>
          <ul className="mt-5 space-y-3 text-xs text-[#657268]">
            {[["Personal details", Boolean(profile.name.trim() && profile.email.trim())], ["Summary", Boolean(profile.summary.trim())], ["Experience", Boolean(profile.experience.trim())]].map(([label, done]) => <li key={label as string}>{done ? "✓" : "○"} {label as string}</li>)}
            {!hasNumbers && <li className="text-[#b27a30]">+ Add measurable outcomes (only if true)</li>}
            {!profile.projects.trim() && <li className="text-[#b27a30]">+ Add a featured project</li>}
          </ul>
        </aside>
      </div>
    </main>
  );
}
