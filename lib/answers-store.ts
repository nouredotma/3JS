import type { BlossomSubmission } from "@/lib/blossom-questions"
import { getSubmissionsFromDb, saveSubmissionToDb } from "@/lib/answers-db"

export async function getSubmissions(): Promise<BlossomSubmission[]> {
  return getSubmissionsFromDb()
}

export async function saveSubmission(
  submission: Omit<BlossomSubmission, "id" | "submittedAt">,
): Promise<BlossomSubmission> {
  return saveSubmissionToDb(submission)
}
