/** Seconds → "mm:ss". */
export const formatTime = (totalSeconds: number): string => {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (whole % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
};
