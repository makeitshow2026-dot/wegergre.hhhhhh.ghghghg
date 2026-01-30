/* eslint-disable react/jsx-props-no-spreading */
/* eslint-disable prefer-destructuring */
/* eslint-disable react/no-array-index-key */
import React, { memo, useState, useCallback, CSSProperties, useEffect } from 'react';
import SingleOTPInput from '../SingleOtpInput';
import icons from '../../config/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../Redux';
import { GLOBAL } from '../../data/globals';
import Icon from '../Icon';

export interface OTPInputProps {
  length: number;
  onChangeOTP: (otp: string) => any;

  autoFocus?: boolean;
  isNumberInput?: boolean;
  disabled?: boolean;

  style?: CSSProperties;
  className?: string;

  inputStyle?: CSSProperties;
  inputClassName?: string;
  handleSubmit?: () => any;
  isReset?: boolean;
  isClearBtnEnable?: boolean;
}

export function OTPInputComponent(props: OTPInputProps) {
  const {
    length,
    isNumberInput,
    autoFocus,
    disabled,
    onChangeOTP,
    inputClassName,
    inputStyle,
    handleSubmit,
    isReset,
    isClearBtnEnable,
    ...rest
  } = props;

  const [activeInput, setActiveInput] = useState(0);
  const [otpValues, setOTPValues] = useState(Array<string>(length).fill(''));
  const isDisableOtpPaste = useSelector((state: RootState) => state.config.launchConfig.isDisableOtpPaste);

  useEffect(() => {
    if (isReset) {
      setOTPValues(Array(length).fill(''));
      setActiveInput(0);
    }
  }, [isReset]);

  // Helper to return OTP from inputs
  const handleOtpChange = useCallback(
    (otp: string[]) => {
      const otpValue = otp.join('');
      onChangeOTP(otpValue);
    },
    [onChangeOTP],
  );

  // Helper to return value with the right type: 'text' or 'number'
  const getRightValue = useCallback(
    (str: string) => {
      let changedValue = str;

      if (!isNumberInput || !changedValue) {
        return changedValue;
      }

      return Number(changedValue) >= 0 ? changedValue : '';
    },
    [isNumberInput],
  );

  // Change OTP value at focussing input
  const changeCodeAtFocus = useCallback(
    (str: string) => {
      const updatedOTPValues = [...otpValues];
      updatedOTPValues[activeInput] = str[0] || '';
      setOTPValues(updatedOTPValues);
      handleOtpChange(updatedOTPValues);
    },
    [activeInput, handleOtpChange, otpValues],
  );

  // Focus `inputIndex` input
  const focusInput = useCallback(
    (inputIndex: number) => {
      const selectedIndex = Math.max(Math.min(length - 1, inputIndex), 0);
      setActiveInput(selectedIndex);
    },
    [length],
  );

  const focusPrevInput = useCallback(() => {
    focusInput(activeInput - 1);
  }, [activeInput, focusInput]);

  const focusNextInput = useCallback(() => {
    focusInput(activeInput + 1);
  }, [activeInput, focusInput]);

  // Handle onFocus input
  const handleOnFocus = useCallback(
    (index: number) => () => {
      focusInput(index);
    },
    [focusInput],
  );

  // Handle onChange value for each input
  const handleOnChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = getRightValue(e.currentTarget.value);
      if (!val) {
        e.preventDefault();
        return;
      }
      changeCodeAtFocus(val);
      focusNextInput();
    },
    [changeCodeAtFocus, focusNextInput, getRightValue],
  );

  // Handle onBlur input

  const changeCodeOnDelete = useCallback(
    (str: string) => {
      const updatedOTPValues = [...otpValues];
      updatedOTPValues[activeInput] = str[0] || '';
      updatedOTPValues[activeInput - 1] = str[0] || '';
      setOTPValues(updatedOTPValues);
      handleOtpChange(updatedOTPValues);
    },
    [activeInput, handleOtpChange, otpValues],
  );

  const isOtpValid = useCallback(() => {
    return otpValues.every((value) => value !== '');
  }, [otpValues])

  // Handle onKeyDown input
  const handleOnKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const pressedKey = e.key;

      switch (pressedKey) {
        case GLOBAL.BACKSPACE:
        case GLOBAL.DELETE: {
          e.preventDefault();
          if (otpValues[activeInput]) {
            changeCodeOnDelete('');
            focusPrevInput();
          } else {
            changeCodeOnDelete('');
            focusPrevInput();
          }
          break;
        }
        case GLOBAL.ARROWLEFT: {
          e.preventDefault();
          focusPrevInput();
          break;
        }
        case GLOBAL.ARROWRIGHT: {
          e.preventDefault();
          focusNextInput();
          break;
        }
        case GLOBAL.ENTER:
        case GLOBAL.KEY_CODE_13: {
          e.preventDefault();
          if (isOtpValid())
            handleSubmit && handleSubmit();
          break;
        }
        default: {
          if (pressedKey.match(/^[^a-zA-Z0-9]$/)) {
            e.preventDefault();
          }

          break;
        }
      }
    },
    [activeInput, changeCodeAtFocus, focusNextInput, focusPrevInput, handleSubmit, otpValues],
  );

  const handleOnPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pastedData = e.clipboardData
        .getData('text/plain')
        .trim()
        .slice(0, length - activeInput)
        .split('');
      if (pastedData && !isDisableOtpPaste) {
        let nextFocusIndex = 0;
        const updatedOTPValues = [...otpValues];
        updatedOTPValues.forEach((val, index) => {
          if (index >= activeInput) {
            const changedValue = getRightValue(pastedData.shift() || val);
            if (changedValue) {
              updatedOTPValues[index] = changedValue;
              nextFocusIndex = index;
            }
          }
        });
        setOTPValues(updatedOTPValues);
        setActiveInput(Math.min(nextFocusIndex + 1, length - 1));
      }
    },
    [activeInput, getRightValue, length, otpValues],
  );

  const clearInput = () => {
    if (otpValues[activeInput]) {
      changeCodeOnDelete('');
      focusPrevInput();
    } else {
      changeCodeOnDelete('');
      focusPrevInput();
    }
  }

  return (
    <div {...rest}>
      {Array(length)
        .fill('')
        .map((_, index) => (
          <SingleOTPInput
            key={`SingleInput-${index}`}
            type={isNumberInput ? 'number' : 'text'}
            focus={activeInput === index}
            value={otpValues && otpValues[index]}
            autoFocus={autoFocus}
            onFocus={handleOnFocus(index)}
            onChange={handleOnChange}
            onKeyDown={handleOnKeyDown}
            onPaste={handleOnPaste}
            style={inputStyle}
            className={inputClassName}
            disabled={disabled}
            autoComplete={'one-time-code'}
          />
        ))}
      {!!isClearBtnEnable ?
        <div id="am-otp-input-clear-btn" className='clear-icn ml-28' onClick={clearInput}>
          <Icon name={icons.clearIcn} width={28} height={17} />
        </div>
        :
        null
      }
    </div>
  );
}

const OTPInput = memo(OTPInputComponent);
export default OTPInput;
