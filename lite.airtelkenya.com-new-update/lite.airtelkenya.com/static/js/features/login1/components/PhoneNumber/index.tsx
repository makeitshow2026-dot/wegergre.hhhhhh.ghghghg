import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../../../Redux";
import { PrefixedMsisdn } from "../../../../config/commonInterfaces";
import { isLoginMsisdnsLenComplete } from "../../../../helpers/loginHelper";
import { headings } from "../../../../data/constants";
import Button from "../../../../components/Button/Button";
import useText from "../../../../hooks/useText";
import { getMsisdnFromString } from "../../../../helpers/commonHelpers";
import { sendGA4Event } from "../../../../services/ga4";
import { eventCategory, FORGOT_NUMBER_EVENTS } from "../../../../data/events";
import { isSmallDevice } from "../../../../utils/commonUtils";
import { LOGIN_CONSTANT } from "../../../../data/login";

interface ILoginProps {
  handleSubmitProp: (...args: any[]) => void;
  prefixedMsisdn: PrefixedMsisdn;
  updateValue: (value: string) => void;
  parentErrorMsg: string;
  setParentErrorMsg: (err: string) => void;
  isOtpSending?: boolean
}

export function PhoneNumber({ handleSubmitProp, prefixedMsisdn, updateValue, parentErrorMsg, setParentErrorMsg, isOtpSending }: ILoginProps) {
  const { getText } = useText()
  const countryCode = useSelector((state: RootState) => state.config?.launchConfig?.phoneCode);
  const msisdnLength = useSelector((state: RootState) => state.config?.launchConfig?.msisdnLength);
  const enableSecureSms = useSelector((state: RootState) => state.config?.launchConfig?.enableSecureSms);
  const [canShowCountryCode, setCanShowCountryCode] = useState<boolean>(false);

  const isInputChange = useRef(true)

  const { pasted_msisdn } = FORGOT_NUMBER_EVENTS
  const { SENDING_OTP, SEND_OTP } = LOGIN_CONSTANT

  useEffect(() => {
    if (prefixedMsisdn?.value) setCanShowCountryCode(true);
  }, [prefixedMsisdn])

  const handleBlur = () => {
    if (!prefixedMsisdn.value) {
      setCanShowCountryCode(false);
    }
  }

  const handleOnFocus = () => {
    setCanShowCountryCode(true);
  };


  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value
    if (isInputChange.current) {
      isInputChange.current = false
      if (value.length > 1) {
        sendGA4Event({ category: eventCategory.FORGOT_NUMBER, action: pasted_msisdn, label: pasted_msisdn });
        value = getMsisdnFromString(value)
      }
    }
    if (value === '') {
      isInputChange.current = true
    }
    updateValue(value);
  }

  return (
    <div className="phone-number-ctn w-full mt-32">
      <div className="phone-number-input relative">
        {(canShowCountryCode || !!prefixedMsisdn.value) &&
          <span id="login-country-code" className={`absolute text-18 top-13 left-16 font-medium  pointer-events-none${(parentErrorMsg) ?
            "text-red-500 border-red-500" : " border-E8E8E8 text-secondaryBlack"}`}>
            {countryCode}
          </span>
        }
        <input
          className={`mobile-input-box text-18 h-[52px] border bg-transparent  w-full px-20 py-10  focus:placeholder-transparent 
          ${(parentErrorMsg) ? "text-red-500 border-red-500 placeholder-transparent" :
              " border-textColorPrimary placeholder-textColorPrimary text-textColorPrimary"} ${canShowCountryCode ? "pl-75" : "pl-20"}`}
          type="text"
          minLength={+msisdnLength}
          placeholder={getText("MOBILE_NUMBER")}
          inputMode="numeric"
          autoComplete="one-time-code"
          value={prefixedMsisdn.value}
          onChange={handleChange}
          onFocus={handleOnFocus}
          onBlur={handleBlur}
          id="msisdn-number"
          autoFocus={isSmallDevice() ? true : false}
        />
      </div>

      {parentErrorMsg ?
        <div className="error-msg text-red-500 text-12 mt-8 font-[500]" id="login-msisdn-err">
          {getText(parentErrorMsg)}
        </div> : null
      }

      <Button
        text={enableSecureSms ? getText(headings.PROCEED_ALL_CAPS) : getText(isOtpSending ? SENDING_OTP : SEND_OTP)?.toUpperCase()}
        handleClick={handleSubmitProp}
        customStyle={`w-full send-otp-btn mt-16 w-full bg-redSubmitButton text-white font-medium text-center text-14 py-10 rounded-md
        ${!isLoginMsisdnsLenComplete(prefixedMsisdn.value, +msisdnLength) || (parentErrorMsg) ? "opacity-50 pointer-events-none" : ""}`}
        isLoading={isOtpSending}
      />
    </div>
  );
}
