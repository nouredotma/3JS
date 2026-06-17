export type BlossomQuestion = {
  id: string
  question: string
  options: [string, string]
}

export const BLOSSOM_QUESTIONS: BlossomQuestion[] = [
  {
    id: "morning",
    question: "Morning person or night owl?",
    options: ["Morning person", "Night owl"],
  },
  {
    id: "drink",
    question: "Coffee or tea?",
    options: ["Coffee", "Tea"],
  },
  {
    id: "pet",
    question: "Cats or dogs?",
    options: ["Cats", "Dogs"],
  },
  {
    id: "place",
    question: "Beach or mountains?",
    options: ["Beach", "Mountains"],
  },
  {
    id: "weather",
    question: "Rainy day or sunny day?",
    options: ["Rainy day", "Sunny day"],
  },
  {
    id: "vibe",
    question: "Stay in or go out?",
    options: ["Stay in", "Go out"],
  },
  {
    id: "snack",
    question: "Sweet or salty snacks?",
    options: ["Sweet", "Salty"],
  },
  {
    id: "relax",
    question: "Read a book or watch a movie?",
    options: ["Read", "Watch a movie"],
  },
  {
    id: "season",
    question: "Spring or autumn?",
    options: ["Spring", "Autumn"],
  },
  {
    id: "music",
    question: "Quiet music or loud music?",
    options: ["Quiet", "Loud"],
  },
]

export type BlossomSubmission = {
  id: string
  name: string
  answers: Record<string, string>
  submittedAt: string
}
