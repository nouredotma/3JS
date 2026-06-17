"use client"

import { useState } from "react"
import BlossomScene from "@/components/BlossomScene"
import { BLOSSOM_QUESTIONS } from "@/lib/blossom-questions"

type Step = "welcome" | "quiz" | "name" | "done"

export default function BlossomQuiz() {
  const [step, setStep] = useState<Step>("welcome")
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [name, setName] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const currentQuestion = BLOSSOM_QUESTIONS[questionIndex]
  const progress = ((questionIndex + (step === "quiz" ? 1 : 0)) / BLOSSOM_QUESTIONS.length) * 100

  const pickAnswer = (choice: string) => {
    if (!currentQuestion) return

    const nextAnswers = { ...answers, [currentQuestion.id]: choice }
    setAnswers(nextAnswers)

    if (questionIndex < BLOSSOM_QUESTIONS.length - 1) {
      setQuestionIndex((index) => index + 1)
      return
    }

    setStep("name")
  }

  const submitAnswers = async () => {
    setSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, answers }),
      })

      if (!response.ok) {
        throw new Error("Could not save answers")
      }

      setStep("done")
    } catch {
      setError("Something went wrong. Try again?")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative h-svh w-full overflow-hidden">
      <BlossomScene />

      <div className="relative z-10 flex h-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-black/45 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          {step === "welcome" && (
            <div className="text-center">
              <p className="text-4xl">🌸</p>
              <h1 className="mt-4 text-2xl font-semibold text-[#ffd6e0] sm:text-3xl">
                Blossom picks
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                A tiny garden of fun questions. Pick what feels right — there are no wrong answers.
              </p>
              <button
                type="button"
                onClick={() => setStep("quiz")}
                className="mt-8 w-full rounded-2xl bg-gradient-to-r from-[#ff9eb2] to-[#ff7a96] px-6 py-3.5 text-sm font-semibold text-[#1a0f14] transition hover:brightness-110"
              >
                Start
              </button>
            </div>
          )}

          {step === "quiz" && currentQuestion && (
            <div>
              <div className="mb-6">
                <div className="mb-2 flex items-center justify-between text-xs text-white/50">
                  <span>
                    Question {questionIndex + 1} of {BLOSSOM_QUESTIONS.length}
                  </span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#ff9eb2] to-[#ff7a96] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <h2 className="text-center text-xl font-medium leading-snug text-[#ffe8ee] sm:text-2xl">
                {currentQuestion.question}
              </h2>

              <div className="mt-8 grid gap-3">
                {currentQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => pickAnswer(option)}
                    className="rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-left text-sm font-medium text-white transition hover:border-[#ff9eb2]/60 hover:bg-[#ff9eb2]/15 sm:text-base"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === "name" && (
            <div className="text-center">
              <p className="text-3xl">✨</p>
              <h2 className="mt-4 text-xl font-semibold text-[#ffd6e0]">All done!</h2>
              <p className="mt-2 text-sm text-white/70">
                Want to add your name? (optional)
              </p>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                maxLength={40}
                className="mt-6 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-center text-white placeholder:text-white/35 outline-none focus:border-[#ff9eb2]/60"
              />
              {error && <p className="mt-3 text-sm text-[#ff9eb2]">{error}</p>}
              <button
                type="button"
                onClick={submitAnswers}
                disabled={submitting}
                className="mt-6 w-full rounded-2xl bg-gradient-to-r from-[#ff9eb2] to-[#ff7a96] px-6 py-3.5 text-sm font-semibold text-[#1a0f14] transition hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Send my picks"}
              </button>
            </div>
          )}

          {step === "done" && (
            <div className="text-center">
              <p className="text-4xl">🌸</p>
              <h2 className="mt-4 text-2xl font-semibold text-[#ffd6e0]">Thank you!</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                Your picks are saved. Hope this made you smile a little.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
