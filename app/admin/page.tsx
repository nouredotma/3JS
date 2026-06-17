"use client"

import { useEffect, useState } from "react"
import { BLOSSOM_QUESTIONS } from "@/lib/blossom-questions"
import type { BlossomSubmission } from "@/lib/blossom-questions"

export default function AdminPage() {
  const [key, setKey] = useState("")
  const [submissions, setSubmissions] = useState<BlossomSubmission[]>([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const loadSubmissions = async (adminKey: string) => {
    setLoading(true)
    setError("")

    try {
      const response = await fetch(`/api/answers?key=${encodeURIComponent(adminKey)}`)
      if (!response.ok) {
        throw new Error("Wrong key or no access")
      }
      const data = await response.json()
      setSubmissions(data)
    } catch {
      setError("Could not load answers. Check your admin key.")
      setSubmissions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("blossom-admin-key")
    if (saved) {
      setKey(saved)
      loadSubmissions(saved)
    }
  }, [])

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    sessionStorage.setItem("blossom-admin-key", key)
    loadSubmissions(key)
  }

  const questionLabel = (id: string) =>
    BLOSSOM_QUESTIONS.find((question) => question.id === id)?.question ?? id

  return (
    <main className="min-h-svh bg-[#0a0a0a] p-6 text-white">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold text-[#ffd6e0]">Blossom answers</h1>
        <p className="mt-2 text-sm text-white/60">Private page — only you should see this.</p>

        <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <input
            type="password"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            placeholder="Admin secret"
            className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 outline-none focus:border-[#ff9eb2]/60"
          />
          <button
            type="submit"
            disabled={loading || !key}
            className="rounded-xl bg-[#ff9eb2] px-5 py-2.5 text-sm font-semibold text-[#1a0f14] disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load"}
          </button>
        </form>

        {error && <p className="mt-4 text-sm text-[#ff9eb2]">{error}</p>}

        <div className="mt-8 space-y-4">
          {submissions.length === 0 && !loading && !error && (
            <p className="text-sm text-white/50">No answers yet.</p>
          )}

          {submissions.map((submission) => (
            <article
              key={submission.id}
              className="rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-medium text-[#ffd6e0]">{submission.name}</h2>
                <time className="text-xs text-white/45">
                  {new Date(submission.submittedAt).toLocaleString()}
                </time>
              </div>

              <ul className="mt-4 space-y-2">
                {Object.entries(submission.answers).map(([id, answer]) => (
                  <li key={id} className="text-sm text-white/80">
                    <span className="text-white/50">{questionLabel(id)}</span>
                    <br />
                    <span className="font-medium text-[#ffb7c5]">{answer}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
