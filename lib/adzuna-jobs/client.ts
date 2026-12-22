import type { Profile } from "@/lib/resume/profile";

export async function syncCareerProfile(profile: Profile): Promise<{ synced: true } | { synced: false; error: string }> {
  try {
    const response = await fetch("/api/adzuna-jobs/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceResume: {
          headline: profile.headline,
          location: profile.location,
          experience: profile.experience,
          projects: profile.projects,
          education: profile.education,
          skills: profile.skills,
        },
      }),
    });
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return { synced: false, error: "The job profile service returned an invalid response." };
    }
    if (!response.ok) {
      const message =
        typeof payload === "object" && payload !== null && "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : `Job profile sync failed (${response.status}).`;
      return { synced: false, error: message };
    }
    return { synced: true };
  } catch {
    return { synced: false, error: "Could not reach the job profile service." };
  }
}
