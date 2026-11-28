import { Suspense } from "react";
import { ResumeEditor } from "@/components/resume-editor";

type Props = { params: Promise<{ resumeId: string }> };

export default function SavedResumePage({ params }: Props) {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-[#68746d]">Loading saved resume...</main>}>
      <SavedResumeContent params={params} />
    </Suspense>
  );
}

async function SavedResumeContent({ params }: Props) {
  const { resumeId } = await params;
  return <ResumeEditor resumeId={resumeId} />;
}
