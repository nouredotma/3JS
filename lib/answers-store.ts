import { promises as fs } from "fs"
import path from "path"
import type { BlossomSubmission } from "@/lib/blossom-questions"
import {
  getSubmissionsFromDb,
  hasPostgres,
  saveSubmissionToDb,
} from "@/lib/answers-db"

const DATA_DIR = path.join(process.cwd(), "data")
const DATA_FILE = path.join(DATA_DIR, "blossom-responses.json")

async function ensureFileStore() {
  await fs.mkdir(DATA_DIR, { recursive: true })
  try {
    await fs.access(DATA_FILE)
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf-8")
  }
}

async function getSubmissionsFromFile(): Promise<BlossomSubmission[]> {
  await ensureFileStore()
  const raw = await fs.readFile(DATA_FILE, "utf-8")
  return JSON.parse(raw) as BlossomSubmission[]
}

async function saveSubmissionToFile(
  submission: Omit<BlossomSubmission, "id" | "submittedAt">,
): Promise<BlossomSubmission> {
  const submissions = await getSubmissionsFromFile()
  const entry: BlossomSubmission = {
    id: crypto.randomUUID(),
    name: submission.name.trim() || "Anonymous",
    answers: submission.answers,
    submittedAt: new Date().toISOString(),
  }

  submissions.unshift(entry)
  await fs.writeFile(DATA_FILE, JSON.stringify(submissions, null, 2), "utf-8")
  return entry
}

export async function getSubmissions(): Promise<BlossomSubmission[]> {
  if (hasPostgres()) {
    return getSubmissionsFromDb()
  }
  return getSubmissionsFromFile()
}

export async function saveSubmission(
  submission: Omit<BlossomSubmission, "id" | "submittedAt">,
): Promise<BlossomSubmission> {
  if (hasPostgres()) {
    return saveSubmissionToDb(submission)
  }
  return saveSubmissionToFile(submission)
}
