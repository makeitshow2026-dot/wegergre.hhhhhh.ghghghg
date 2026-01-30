import { useState, useEffect, useRef } from 'react';

interface PollingResult<T> {
  startPolling: () => void;
  stopPolling: () => void;
  isTimeouted: boolean;
  isLastCall: {
    current: boolean;
  };
}

function usePolling<T>(fn: () => void, interval: number, timeout: number): PollingResult<T> {
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [isTimeouted, setIsTimeouted] = useState<boolean>(false);
  const timerId = useRef<{ pollingId: NodeJS.Timeout | null; timeoutId: NodeJS.Timeout | null }>({
    pollingId: null,
    timeoutId: null,
  });
  const callCount = useRef<number>(0);
  const isLastCall = useRef<boolean>(false);
  const maxCalls = Math.floor(timeout / interval);


  useEffect(() => {
    // Cleanup function
    return () => {
      reset();
    };
  }, [])

  useEffect(() => {
    if (!isPolling) return; // Only run the effect when polling is active

    // Start polling
    timerId.current.pollingId = setInterval(() => {
      callCount.current++;
      // Set isLastCall when the second-to-last call is reached
      if (callCount.current === maxCalls) {
        isLastCall.current = true;
      }

      // Stop polling if the maximum number of calls is reached
      if (callCount.current >= maxCalls) {
        clearInterval(timerId.current.pollingId!);
        timerId.current.pollingId = null;
        setIsPolling(false);
      }

      fn();
    }, interval);

    // Setup timeout to stop polling
    timerId.current.timeoutId = setTimeout(() => {
      setIsPolling(false);
      setIsTimeouted(true);
      if (timerId.current.pollingId) {
        clearInterval(timerId.current.pollingId);
        timerId.current.pollingId = null;
      }
    }, timeout);
  }, [fn, interval, timeout, isPolling]); // Dependencies include only necessary values

  // Function to start polling
  const startPolling = () => {
    if (isPolling) return; // Prevent multiple starts
    setIsPolling(true);
    setIsTimeouted(false);
    isLastCall.current = false;
    callCount.current = 0;
  };

  // Function to stop polling
  const stopPolling = () => {
    setIsPolling(false);
    reset();
  };

  function reset() {
    if (timerId.current.pollingId) {
      clearInterval(timerId.current.pollingId);
      timerId.current.pollingId = null;
    }
    if (timerId.current.timeoutId) {
      clearTimeout(timerId.current.timeoutId);
      timerId.current.timeoutId = null;
    }
    isLastCall.current = false;
    callCount.current = 0;
  }

  return { startPolling, stopPolling, isLastCall, isTimeouted };
}

export default usePolling;