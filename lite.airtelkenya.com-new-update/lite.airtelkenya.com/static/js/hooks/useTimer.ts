import { useCallback, useEffect, useRef, useState } from "react";

export const useTimer = (defaultTimer: number, stopTimerCallBack?: () => void) => {
  const [timer, setTimer] = useState<number>(defaultTimer);
  const [isTimerActive, setIsTimerActive] = useState<boolean>(false);

  const timerID = useRef<NodeJS.Timeout | null>(null);

  const clearTimer = useCallback(() => {
    if (timerID.current) {
      clearInterval(timerID.current);
      timerID.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer(); // Clear any existing timer before starting a new one
    setTimer(defaultTimer); // Reset the timer to the default value
    setIsTimerActive(true); // Activate the timer
  }, [clearTimer, defaultTimer]);

  useEffect(() => {
    if (isTimerActive && timer > 0) {
      timerID.current = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      clearTimer();
      setIsTimerActive(false);
      stopTimerCallBack?.(); // Trigger the callback when the timer ends
    }

    return () => {
      clearTimer();
    };
  }, [isTimerActive, timer, clearTimer, stopTimerCallBack]);

  return { timer, startTimer, clearTimer };
};