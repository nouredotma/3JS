import BlossomQuiz from "@/components/BlossomQuiz"

export const metadata = {
  title: "Blossom picks",
  description: "A small blossom garden of fun questions.",
}

export default function BlossomPage() {
  return (
    <main className="h-svh w-full overflow-hidden">
      <BlossomQuiz />
    </main>
  )
}
