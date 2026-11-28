"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { calculateProfileStrength, isValidProfilePhoto, parseEntries, PROFILE_KEY, type Profile } from "@/lib/resume/profile";
import { useStoredProfile, useUserStorageId, writeStorage } from "@/lib/resume/store";

type EntryKey = "experience" | "projects" | "education";
type EditableEntry = { heading: string; details: string };

const personalFields: [keyof Profile, string][] = [
  ["name", "Full name"], ["headline", "Professional headline"], ["location", "Location"], ["email", "Email"],
  ["phone", "Phone"], ["website", "Website"], ["linkedin", "LinkedIn"], ["github", "GitHub"],
];

const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

const entrySections: { key: EntryKey; label: string; addLabel: string; titlePlaceholder: string; detailsLabel: string }[] = [
  { key: "experience", label: "Work experience", addLabel: "Add work experience", titlePlaceholder: "Job title, company, dates", detailsLabel: "Responsibilities and achievements" },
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
  const [status, setStatus] = useState<"" | "saved" | "error">("");
  const [photoError, setPhotoError] = useState("");
  const profile = draft ?? stored;

  const update = (key: keyof Profile, value: string) => setDraft({ ...profile, [key]: value });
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
  };

  const save = () => {
    const updatedProfile = { ...profile };
    for (const section of entrySections) {
      const entries = entryDraft[section.key];
      if (entries) updatedProfile[section.key] = serializeEntries(entries);
    }
    const ok = writeStorage(PROFILE_KEY, JSON.stringify(updatedProfile), userId);
    setDraft(null);
    setEntryDraft({});
    setStatus(ok ? "saved" : "error");
    setTimeout(() => setStatus(""), 2200);
  };

  const strength = calculateProfileStrength(profile);
  const hasNumbers = /\d{2,}%|\d+\+|\$\d|\d+x\b/.test(profile.experience);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-8">
      <div className="flex items-center justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Master profile</p><h1 className="mt-1 text-3xl font-black">Career profile</h1></div>
        <div className="flex items-center gap-3">
          {status === "error" && <span className="text-xs font-bold text-[#b3402f]">Could not save (browser storage unavailable)</span>}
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
            <h2 className="mb-1 font-black">Professional summary</h2>
            <textarea rows={3} value={profile.summary} onChange={(event) => update("summary", event.target.value)} className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-3 text-sm leading-6 outline-none focus:border-[#2f7958]" />
          </section>
          {entrySections.map(({ key, label, addLabel, titlePlaceholder, detailsLabel }) => {
            const entries = entryDraft[key] ?? toEditableEntries(profile[key]);
            return (
              <section key={key} className="rounded-xl border border-[#e1e6e0] bg-white p-5">
                <h2 className="mb-1 font-black">{label}</h2>
                <p className="mb-3 text-xs text-[#879087]">
                  {key === "experience" ? "Add each role separately. Enter the role, company, and dates as the title." :
                    key === "projects" ? "Add a title and description for each project." :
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
                          aria-label={`Remove ${label.toLowerCase()} entry ${index + 1}`}
                          title={`Remove ${label.toLowerCase()} entry`}
                          className="-mr-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9b5145] hover:bg-[#fff1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5145]"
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
                      <label className="mt-3 block text-xs font-bold text-[#68746d]">
                        {detailsLabel}
                        <textarea
                          value={entry.details}
                          onChange={(event) => {
                            const next = [...entries];
                            next[index] = { ...entry, details: event.target.value };
                            updateEntries(key, next);
                          }}
                          disabled={!entry.heading.trim()}
                          rows={key === "projects" ? 3 : 2}
                          placeholder={entry.heading.trim() ? detailsLabel : "Enter a title first"}
                          className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal leading-6 outline-none focus:border-[#2f7958] disabled:bg-[#f5f7f4] disabled:text-[#929b94]"
                        />
                      </label>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateEntries(key, [...entries, { heading: "", details: "" }])}
                  className="mt-3 rounded-lg border border-[#cbd9ce] px-3 py-2 text-xs font-bold text-[#215c43] hover:bg-[#edf4ef]"
                >
                  + {addLabel}
                </button>
              </section>
            );
          })}
          <section className="rounded-xl border border-[#e1e6e0] bg-white p-5">
            <h2 className="mb-1 font-black">Skills</h2>
            <p className="mb-3 text-xs text-[#879087]">Separate with commas.</p>
            <textarea rows={3} value={profile.skills} onChange={(event) => update("skills", event.target.value)} className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-3 text-sm leading-6 outline-none focus:border-[#2f7958]" />
          </section>
        </div>
        <aside className="h-fit rounded-xl border border-[#e1e6e0] bg-white p-5">
          <p className="text-sm font-black">Profile strength</p>
          <div className="mt-4 flex items-end justify-between"><span className="text-3xl font-black text-[#2f7958]">{strength}%</span><span className="text-xs text-[#929b94]">{strength >= 80 ? "Strong" : strength >= 50 ? "Good" : "Getting started"}</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf0ec]"><div className="h-full rounded-full bg-[#2f7958]" style={{ width: `${strength}%` }} /></div>
          <ul className="mt-5 space-y-3 text-xs text-[#657268]">
            {[["Personal details", Boolean(profile.name.trim() && profile.email.trim())], ["Professional summary", Boolean(profile.summary.trim())], ["Work experience", Boolean(profile.experience.trim())]].map(([label, done]) => <li key={label as string}>{done ? "✓" : "○"} {label as string}</li>)}
            {!hasNumbers && <li className="text-[#b27a30]">+ Add measurable outcomes (only if true)</li>}
            {!profile.projects.trim() && <li className="text-[#b27a30]">+ Add a featured project</li>}
          </ul>
        </aside>
      </div>
    </main>
  );
}
