import { useState, useLayoutEffect, useRef, RefObject } from "react";

type TextOverflowHook<T extends HTMLElement> = [RefObject<T>, boolean];

const useIsTextOverflow = <T extends HTMLElement>(): TextOverflowHook<T> => {
  const ref = useRef<T>(null);
  const [isOverflowing, setIsOverflowing] = useState<boolean>(false);

  useLayoutEffect(() => {
    const element = ref.current;

    const checkOverflow = () => {
      if (element) {
        setIsOverflowing(element.scrollWidth > element.clientWidth);
      }
      return false;
    }
    checkOverflow();
  }, [])

  return [ref, isOverflowing];
}

export default useIsTextOverflow;