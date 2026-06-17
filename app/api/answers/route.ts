import { NextResponse } from "next/server"
import { BLOSSOM_QUESTIONS } from "@/lib/blossom-questions"
import { getSubmissions, saveSubmission } from "@/lib/answers-store"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const answers = body.answers as Record<string, string> | undefined
    const name = typeof body.name === "string" ? body.name : ""

    if (!answers || typeof answers !== "object") {
      return NextResponse.json({ error: "Invalid answers" }, { status: 400 })
    }

    const validIds = new Set(BLOSSOM_QUESTIONS.map((question) => question.id))
    const cleaned: Record<string, string> = {}

    for (const [key, value] of Object.entries(answers)) {
      if (!validIds.has(key) || typeof value !== "string") continue
      cleaned[key] = value
    }

    if (Object.keys(cleaned).length !== BLOSSOM_QUESTIONS.length) {
      return NextResponse.json({ error: "Incomplete answers" }, { status: 400 })
    }

    const submission = await saveSubmission({ name, answers: cleaned })
    return NextResponse.json({ ok: true, id: submission.id })
  } catch {
    return NextResponse.json({ error: "Failed to save" }, { status: 500 })
  }
}

export async function GET(request: Request) {
  const secret = process.env.ADMIN_SECRET
  const key = request.nextUrl.searchParams.get("key")

  if (!secret || key !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const submissions = await getSubmissions()
  return NextResponse.json(submissions)
}
