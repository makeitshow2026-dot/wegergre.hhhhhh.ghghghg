/* eslint-disable react/jsx-props-no-spreading */
import React, { memo, useRef, useLayoutEffect } from "react";
import usePrevious from "../../hooks/usePervious";
import { isSmallDevice } from "../../utils/commonUtils";

export interface SingleOTPInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  focus?: boolean;
}

export function SingleOTPInputComponent(props: SingleOTPInputProps) {
  const { focus, autoFocus, className, ...rest } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocus = usePrevious(!!focus);

  useLayoutEffect(() => {
    if (inputRef.current) {
      if (focus && autoFocus) {
        inputRef.current.focus();
      }
      if (focus && autoFocus && focus !== prevFocus) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [autoFocus, focus, prevFocus]);

  return <input id="input" className={`${className} w-full text-16 text-[#000]`} ref={inputRef} {...rest} type="password" inputMode={`${isSmallDevice() ? "tel" : "numeric"}`} />;
}

const SingleOTPInput = memo(SingleOTPInputComponent);
export default SingleOTPInput;
