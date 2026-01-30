import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { RootState } from "../../../../Redux";
import { callGetLOB } from "../../../../Redux/slices/globalSlice";
import { PrefixedMsisdn } from "../../../../config/commonInterfaces";
import { createGetLOBPayload } from '../../../../helpers/loginHelper';
import { sendGA4Event } from "../../../../services/ga4";
import { checkAndUpdateOfflinePopupFlag, getHEMsisdnFromLs, getAutoLogin, openDialerWithNumber, parseMsisdn, removePrefix, removeZeroFromStart, setIsGuestUser, setPhoneNumberToLs } from "../../../../utils/commonUtils";
import { PhoneNumber } from "../PhoneNumber";
import { isLoginMsisdnsLenComplete, isLoginMsisdnsLenInLimit } from '../../../../helpers/loginHelper';
import { checkIsOnline } from "../../../../helpers/commonHelpers";
import { isSecureSmsSupported, sendOtp } from '../../../../helpers/loginHelper';
import Bowser from "bowser";
import { FORGOT_NUMBER_CONST, IS_GUEST_USER, OFFLINE_MESSAGE, fallbackTranslations } from "../../../../data/constants";
import { getOS } from "../../../../utils/browserDetails";
import { HOME_PAGE, LOGIN_ROUTE } from "../../../../routes/routeConstants";
import { removeSessionStorage } from "../../../../utils/localStorage";
import Button from "../../../../components/Button/Button";
import { LOGIN_CONSTANT } from "../../../../data/login";
import useText from "../../../../hooks/useText";
import Divider from "../../../../components/Divider";
import { eventCategory, FORGOT_NUMBER_EVENTS, LOGIN_REASON_CODE_LIST, LOGIN_REASON_DESC_LIST } from "../../../../data/events";
import { sendLoginTCREvents } from "../../../../helpers/eventHelper";
import { LOGIN_EVENT_TYPES, LOGIN_PHASE, LOGIN_TYPES } from "../../../../data/globals";

interface ILoginProps {
  setDoShowOTPScreen: (val: boolean) => void,
  setOTPId: (val: string) => void;
  sendSecureSmsToken: () => void;
  secureSmsError: string;
}

export function Login({ setDoShowOTPScreen, setOTPId, sendSecureSmsToken, secureSmsError }: ILoginProps) {
  const { getText } = useText()
  const [prefixedPhoneNumber, _setPhoneNumber] = useState<PrefixedMsisdn>({ value: "" }),
    [isOtpSending, setIsOtpSending] = useState<boolean | undefined>(false),
    [isLobChecking, setIsLobChecking] = useState<boolean | undefined>(false),
    [apiErrorMsg, setApiErrorMsg] = useState(""),
    msisdnLength = useSelector((state: RootState) => state?.config?.launchConfig?.msisdnLength) || "9",
    dispatch = useDispatch(), navigate = useNavigate();
  const enableSecureSms = useSelector((state: RootState) => state.config?.launchConfig?.enableSecureSms);
  const secureSmsNonSupportedBrowsers = useSelector((state: RootState) => state.config?.launchConfig?.secureSmsNonSupportedBrowsers);
  const isGuestLoginIsEnabled = useSelector((state: RootState) => state.config?.launchConfig?.guestConfig?.isEnabled);
  const newSendOtpLoaderFlag = useSelector((state: RootState) => state.config?.launchConfig?.newSendOtpLoaderFlag);
  const isAutoLoginEnable = useSelector((state: RootState) => state.config?.launchConfig?.isAutoLoginEnable);
  const { isEnable: isForgotNumberFlag, dialerNo } = useSelector((state: RootState) => state.config?.launchConfig?.forgotNumberConfig)
  const { FORGOT_YOUR_NUMBER, CLICK_HERE } = FORGOT_NUMBER_CONST;
  const isDesktopView = useSelector((state: RootState) => state.globalStore.isDesktopView);

  const setPhoneNumber = (value: string) => _setPhoneNumber({ ...prefixedPhoneNumber, value });
  //msisdn without prefix
  const rawMsisdn = removePrefix(prefixedPhoneNumber);

  const { CONTINUE_WITHOUT_LOGIN, LOGIN_HEADING_V2 } = LOGIN_CONSTANT;
  const msisdn = getHEMsisdnFromLs();
  const autoLogin = getAutoLogin();

  useEffect(() => {
    const os = getOS();
    const browser = Bowser.getParser(window?.navigator?.userAgent)?.getBrowser();
    sendGA4Event({ category: "login", action: "login_screenviewed", data: { "browser_name": browser?.name || "", "browser_version": browser.version || "", "os_details": os?.name || "", "os_version": os.version || "", "os_versionName": os.versionName || "", "screen_size": `${window?.screen?.width}*${window?.screen?.height}` } });
    removeSessionStorage(IS_GUEST_USER);
    checkAutoLoging()
  }, []);

  useEffect(() => {
    if (secureSmsError)
      setApiErrorMsg(secureSmsError);
  }, [secureSmsError]);

  const checkAutoLoging = ()=>{
    if (isAutoLoginEnable && msisdn && autoLogin === 'true') {
      const rawMsisdn = removePrefix({ value: msisdn });
      if(onMsisdnChange(msisdn))
        handleSubmit(rawMsisdn);
    }
  }

  const handleSubmit = (msisdn = rawMsisdn) => {
    if (!(isLobChecking || isOtpSending)) {
      setApiErrorMsg("");
      if (msisdn) {
        setIsLobChecking(true)
        dispatch(callGetLOB(createLOBPayload(msisdn)));
      }
    }
  }

  const proceedSendOtp = (msisdn: string) => {
    sendGA4Event({ category: "login", action: "login_otp_otprequestinitiated" });
    sendLoginTCREvents({ eventType: LOGIN_EVENT_TYPES.LOGIN_INITIATED, loginType: LOGIN_TYPES.OTP, status: LOGIN_PHASE.INITIATED, reason: { code: LOGIN_REASON_CODE_LIST.OTP_SENT, description: LOGIN_REASON_DESC_LIST.OTP_SENT_TO_MSISDN} })
    newSendOtpLoaderFlag && setIsOtpSending(true)
    sendOtp(msisdn, setApiErrorMsg, setDoShowOTPScreen, setOTPId, setIsOtpSending, newSendOtpLoaderFlag);
    setPhoneNumberToLs(msisdn);
  }

  const proceedSecureSms = () => {
    sendLoginTCREvents({ eventType: LOGIN_EVENT_TYPES.LOGIN_INITIATED, loginType: LOGIN_TYPES.SECURE_SMS, status: LOGIN_PHASE.INITIATED, reason: { code: LOGIN_REASON_CODE_LIST.SECURE_SMS_TOKEN_SENT, description: LOGIN_REASON_DESC_LIST.SECURE_SMS_TOKEN_SENT} })
    sendSecureSmsToken();
  }

  const createLOBPayload = (_rawMsisdn: string) => createGetLOBPayload(parseMsisdn(_rawMsisdn),
    (isAirtel, isPostpaidNum, isBroadband) => {
      let isValid = isAirtel && !isPostpaidNum && !isBroadband;
      if (isValid) {
        setApiErrorMsg("");
        sendGA4Event({ category: "login", action: "msisdn_is_gsm" });
        sendGA4Event({ category: "login", action: "navigate_to_otp_page" });
        if (enableSecureSms && isSecureSmsSupported(secureSmsNonSupportedBrowsers)) proceedSecureSms()
        else proceedSendOtp(_rawMsisdn)
      }
      else if (!isAirtel) {
        setApiErrorMsg("PLEASE_ENTER_AIRTEL_NUM");
        sendGA4Event({ category: "login", action: "invalid_phone_number" });
        setDoShowOTPScreen(false);
      }
      else if (isBroadband || isPostpaidNum) {
        setApiErrorMsg("PLEASE_ENTER_PREPAID_NUM");
        if (isPostpaidNum)
          sendGA4Event({ category: "login", action: "msisdn_is_postpaid" });
        if (isBroadband)
          sendGA4Event({ category: "login", action: "msisdn_is_hbb" });
        sendGA4Event({ category: "login", action: "invalid_phone_number" });
        setDoShowOTPScreen(false);
      }

      setIsLobChecking(false)
    },
    (errorMsg) => {
      if (!checkIsOnline()) {
        setApiErrorMsg(fallbackTranslations[OFFLINE_MESSAGE]);
        return
      }
      setApiErrorMsg(errorMsg || "SOME_ERR");
      setDoShowOTPScreen(false);
      setIsLobChecking(false);
    },
    true
  )

  const onMsisdnChange = (value: string) => {
    if (!isLoginMsisdnsLenInLimit(value, +msisdnLength) || !/^(?!00)[0-9]*$/.test(value))
      return;
    setPhoneNumber(value);
    setApiErrorMsg("");

    if (isLoginMsisdnsLenComplete(value, +msisdnLength)) {
      const _rawMsisdn = removeZeroFromStart(value);
      setPhoneNumberToLs(_rawMsisdn);
      sendGA4Event({ category: "login", action: "login_otp_msisdnentered" });
      return true
    }
  }

  const handleGuestLogin = useCallback(() => {
    if (checkAndUpdateOfflinePopupFlag()) {
      setIsGuestUser(true);
      navigate(HOME_PAGE, { state: { from: LOGIN_ROUTE, replace: true } });
      sendGA4Event({ category: "login", action: "login_guest_continue_clicked" });
    }
  }, [])

  const handleForgotNumberClick = () => {
    if (!isOtpSending) {
      const { know_your_number_click } = FORGOT_NUMBER_EVENTS
      sendGA4Event({ category: eventCategory.FORGOT_NUMBER, action: know_your_number_click, label: know_your_number_click });
      openDialerWithNumber(`tel:${dialerNo}`)
    }
  }

  return <div className="rounded-[8px]  shadow-[0_0px_10px_#00000027] p-20 py-40">
    <div className="text-18 font-medium flex justify-center login-heading text-secondaryBlack" id="login-heading"> {getText(LOGIN_HEADING_V2)}</div>
    <div className="phone-number-wrapper mt-[-8px] gap-10 flex flex-col">
      <PhoneNumber parentErrorMsg={apiErrorMsg} updateValue={onMsisdnChange} setParentErrorMsg={setApiErrorMsg}
        handleSubmitProp={handleSubmit} prefixedMsisdn={prefixedPhoneNumber} isOtpSending={isLobChecking || isOtpSending} />
      {isForgotNumberFlag && !isDesktopView ? <div id="forget-number" className="text-14 gap-5 self-center mt-8 ">{getText(FORGOT_YOUR_NUMBER)}<a tabIndex={0} onClick={handleForgotNumberClick} className="text-14 text-blueColor font-bold p-2">{getText(CLICK_HERE)}</a></div> : null}
      {isGuestLoginIsEnabled &&
        <>
          <div className="flex flex-row gap-10 items-center mt-8 w-full font-medium text-center text-14">
            <Divider />
            {getText("OR")}
            <Divider />
          </div>
          <Button 
            text={getText(CONTINUE_WITHOUT_LOGIN)}
            customStyle="w-full send-otp-btn guest-login-btn mt-8 w-full bg-whiteSubmitButton text-blueColor border border-solid border-blueColor font-medium text-center text-14 py-10 px-5 rounded-md"
            handleClick={handleGuestLogin}
            isDisable={isOtpSending}
          />
        </>}
    </div>
  </div>
}
