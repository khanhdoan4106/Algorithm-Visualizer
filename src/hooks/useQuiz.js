import { useEffect, useMemo, useState } from "react";
import usePlayer from "./usePlayer.js";

// A player that stops at the steps with a question (step.ask) while the quiz is on.
export default function useQuiz(steps) {
  const [quiz, setQuiz] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const questions = useMemo(() => (quiz ? steps.map((s) => (s.ask ? { kind: "choice", ...s.ask } : null)) : null), [quiz, steps]);
  const player = usePlayer(steps, questions);
  const question = questions?.[player.index] ?? null;
  useEffect(() => setFeedback(null), [steps]);

  return {
    player,
    quiz,
    question,
    feedback,
    score,
    answer: (choice) => {
      const ok = choice === question.answer;
      setFeedback({ ok, why: question.why });
      setScore((s) => ({ right: s.right + ok, total: s.total + 1, streak: ok ? s.streak + 1 : 0 }));
      player.advance();
    },
    toggle: () => {
      setQuiz(!quiz);
      setFeedback(null);
      setScore({ right: 0, total: 0, streak: 0 });
      player.reset();
    },
  };
}
