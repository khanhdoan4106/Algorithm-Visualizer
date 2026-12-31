import { useEffect, useState } from "react";

// Step-through controller shared by every visualizer.
// Playback stops at every index where stops[index] is set (quiz questions).
export default function usePlayer(steps, stops) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5); // 1 (slow) .. 10 (fast)
  const last = Math.max(0, steps.length - 1);

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!playing) return;
    if (index >= last || stops?.[index]) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), 1100 - speed * 100);
    return () => clearTimeout(t);
  }, [playing, index, speed, last, stops]);

  // Stepping by hand stops the animation, so it does not run on under the reader.
  const goTo = (move) => {
    setPlaying(false);
    setIndex((i) => Math.max(0, Math.min(move(i), last)));
  };

  return {
    index: Math.min(index, last),
    step: steps[Math.min(index, last)],
    total: steps.length,
    playing,
    speed,
    setSpeed,
    play: () => {
      if (index >= last) setIndex(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    // Leaves a question behind and plays on to the next one.
    advance: () => {
      setIndex((i) => Math.min(i + 1, last));
      setPlaying(true);
    },
    next: () => goTo((i) => i + 1),
    prev: () => goTo((i) => i - 1),
    reset: () => goTo(() => 0),
    end: () => goTo(() => last),
    seek: (i) => goTo(() => i),
  };
}
