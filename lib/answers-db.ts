import type { BlossomSubmission } from "@/lib/blossom-questions"

export function hasPostgres() {
  return Boolean(process.env.POSTGRES_URL)
}

let tableReady = false

export async function ensureSubmissionsTable() {
  if (!hasPostgres() || tableReady) return

  const { sql } = await import("@vercel/postgres")
  await sql`
    CREATE TABLE IF NOT EXISTS blossom_submissions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      answers JSONB NOT NULL,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  tableReady = true
}

type SubmissionRow = {
  id: string
  name: string
  answers: Record<string, string>
  submitted_at: string
}

export async function getSubmissionsFromDb(): Promise<BlossomSubmission[]> {
  await ensureSubmissionsTable()
  const { sql } = await import("@vercel/postgres")

  const { rows } = await sql<SubmissionRow>`
    SELECT id, name, answers, submitted_at
    FROM blossom_submissions
    ORDER BY submitted_at DESC
  `

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    answers: row.answers,
    submittedAt: new Date(row.submitted_at).toISOString(),
  }))
}

export async function saveSubmissionToDb(
  submission: Omit<BlossomSubmission, "id" | "submittedAt">,
): Promise<BlossomSubmission> {
  await ensureSubmissionsTable()
  const { sql } = await import("@vercel/postgres")

  const entry: BlossomSubmission = {
    id: crypto.randomUUID(),
    name: submission.name.trim() || "Anonymous",
    answers: submission.answers,
    submittedAt: new Date().toISOString(),
  }

  await sql`
    INSERT INTO blossom_submissions (id, name, answers, submitted_at)
    VALUES (
      ${entry.id},
      ${entry.name},
      ${JSON.stringify(entry.answers)}::jsonb,
      ${entry.submittedAt}
    )
  `

  return entry
}
