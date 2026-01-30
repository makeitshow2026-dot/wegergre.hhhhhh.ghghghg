import { useCallback, useEffect, useState } from "react";

import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { sendGA4Event } from "../../services/ga4";
import { EventTypes } from "../../data/eventTypes";
import { sendEvent } from "../../services/eventService";
import { COMPATIBILITY_EVENTS, eventCategory, HE_LOGIN_EVENTS, LOGIN_REASON_CODE_LIST, LOGIN_REASON_DESC_LIST, TECH_EVENTS } from "../../data/events";
import { removeSessionStorage } from "../../utils/localStorage";
import { HE_Error, HOME_PAGE, LOGIN_ROUTE } from "../../routes/routeConstants";
import { LS_TEXT } from "../../features/WebLandingPage/constants";
import { callLaunchConfigApi } from "../../Redux/slices/configSlice";
import { LANDING_PAGE_EVENTS } from "../../data/eventActions";
import { EventAction } from "../../data/events";
import { fetchGSMBalances } from "../../helpers/loginHelper";
import { callFetchTranslations } from "../../Redux/slices/translationSlice";
import { BROWSER_NAME_FAILED, BROWSER_VERSION_FAILED, IS_GUEST_USER, RESOLUTION_FAILED } from "../../data/constants";
import {
  checkIos,
  checkMinimumScreenSize,
  checkValidBrowser,
  deletePhoneNumberFromLs,
  getAuthTokenFromCookie,
  getAuthTokenFromLs,
  getHeFailureMsgFromCookie,
  getHeStatusFromCookie,
  getMsisdnFromCookie,
  getPhoneNumberFromLs,
  isWifiConnected,
  setAuthTokenToLs,
  setHEMsisdnToLs,
  setIsAutoLogin,
  setPhoneNumberToLs
} from "../../utils/commonUtils";
import { sendCompatibilityEvents, sendNetworkTypeEvent, sendLoginTCREvents } from "../../helpers/eventHelper";
import { RootState } from "../../Redux";
import { LOGIN_EVENT_TYPES, LOGIN_PHASE, LOGIN_TYPES } from "../../data/globals";
import { getParamValue } from "../../features/PaymentGatewayCard/utils";

const useLogin = () => {
  const [isHeLogin, setHeLogin] = useState(true);
  const [isWifiOn, setIsWifiOn] = useState(false);
  const [isReInitaiting, setIsReInitaiting] = useState(false);
  let heInitUrl = '';

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isLoginPage = window.location.pathname === LOGIN_ROUTE;

  let token = getAuthTokenFromCookie(),
    status = getHeStatusFromCookie(),
    msisdn = getMsisdnFromCookie(),
    loggedInNumber = getPhoneNumberFromLs();

  const heFailureMsg = getHeFailureMsgFromCookie();
  const isDesktopView = useSelector((state: RootState) => state.globalStore.isDesktopView);
  useEffect(() => {
    sendEvents();
    sendGA4Event({ category: eventCategory.TECH_EVENT, action: TECH_EVENTS.TE_he_login_component_mounted });
    removeSessionStorage(IS_GUEST_USER);
    if (loggedInNumber && getAuthTokenFromLs()) {
      navigate(HOME_PAGE, { state: { from: LOGIN_ROUTE }, replace: true });
    } else if (isRedirected()) {
      if(loggedInNumber) deletePhoneNumberFromLs()
      if (status.toLocaleLowerCase() === "success" && token && msisdn) {
        handleHeSuccess()
      } else {
        handleHeFail();
      }
    } else {
      if(loggedInNumber) deletePhoneNumberFromLs()
      sendNetworkTypeEvent();
      callConfigAPI();
    }
  }, []);

  const callConfigAPI = () => {
    dispatch(callLaunchConfigApi({
      callback: function (response: any) {
        const appSource = getParamValue("app_source")
        if(appSource) sendGA4Event({ category: eventCategory.LOGIN, action: `source_${appSource}` });

        const isHeDisable = response?.isHeDisable ?? true;
        heInitUrl = response?.heInitUrl;
        sendGA4Event({ category: eventCategory.COMPATIBILITY, action: COMPATIBILITY_EVENTS.compatibility_check_init, label: COMPATIBILITY_EVENTS.compatibility_check_init });
        if (isDesktopView)
          handleHeLogin();
        else if (!checkMinimumScreenSize()) {
          navigate(HE_Error, { state: { errorType: RESOLUTION_FAILED } });
        }
        else if (!checkValidBrowser()) {
          navigate(HE_Error, { state: { errorType: BROWSER_NAME_FAILED } });
        } else if (!checkValidBrowser(true)) {
          navigate(HE_Error, { state: { errorType: BROWSER_VERSION_FAILED } });
        } else if (isHeDisable || isLoginPage) {
          handleHeLogin();
        } else if (!checkValidBrowser(true, true)) {
          sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_error_unsupported_browser, label: HE_LOGIN_EVENTS.he_error_unsupported_browser });
          handleHeLogin();
        } else if (isWifiConnected()) {
          sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_init, label: HE_LOGIN_EVENTS.he_login_init });
          handleWifiStatus();
          return;
        } else if (!isHeDisable) {
          if (!checkValidBrowser(true, false, true) && checkIos()) {
            sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_init, label: HE_LOGIN_EVENTS.he_login_init });
            initHE(heInitUrl)
          } else {
            try {
              sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_init, label: HE_LOGIN_EVENTS.he_login_init, data: { event_callback: () => initHE(heInitUrl) } });
            } catch (e) {
              initHE(heInitUrl);
            }
          }
          sendLoginTCREvents({eventType: LOGIN_EVENT_TYPES.LOGIN_INITIATED, loginType: LOGIN_TYPES.HE, status: LOGIN_PHASE.INITIATED, reason: { code: LOGIN_REASON_CODE_LIST.HE_LOGIN_INITIATED, description: LOGIN_REASON_DESC_LIST.HE_LOGIN_INITIATED }});
          sendCompatibilityEvents("");
        }
      },
      hideLoader: true
    }));
  }

  const handleTranslationCall = () => {
    dispatch(callFetchTranslations({}));
  }

  const handleHeLogin = (heDisableFlag: boolean = true) => {
    heDisableFlag && sendCompatibilityEvents("");
    setHeLogin(false)
    handleTranslationCall()
  }

  const handleHeSuccess = () => {
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_enriched, label: HE_LOGIN_EVENTS.he_enriched });
    setAuthTokenToLs(token);
    setPhoneNumberToLs(msisdn);
    setHEMsisdnToLs(msisdn);
    setIsAutoLogin(true);
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_success, label: HE_LOGIN_EVENTS.he_login_success });
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_finish, label: HE_LOGIN_EVENTS.he_finish });
    sendLoginTCREvents({eventType: LOGIN_EVENT_TYPES.LOGIN_SUCCESS, loginType: LOGIN_TYPES.HE, status: LOGIN_PHASE.SUCCESS, reason: { code: LOGIN_REASON_CODE_LIST.HE_LOGIN_SUCCESS, description: LOGIN_REASON_DESC_LIST.HE_LOGIN_SUCCESSFUL }});
    navigate(HOME_PAGE, { state: { from: LOGIN_ROUTE }, replace: true });
    fetchGSMBalances({ fetchLoan: true });
    sendEvent({ eventType: EventTypes.PAGE_VIEW, action: EventAction.SPLASH_SCREEN_PAGE_VIEW });
  }

  const handleHeFail = () => {
    handleHeLogin(false);
    if (heFailureMsg) {
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_other_error, label: HE_LOGIN_EVENTS.he_login_other_error });
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_failed, label: HE_LOGIN_EVENTS.he_failed });
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_finish, label: HE_LOGIN_EVENTS.he_finish });
      sendLoginTCREvents({eventType: LOGIN_EVENT_TYPES.LOGIN_FAILURE, loginType: LOGIN_TYPES.HE, status: LOGIN_PHASE.FAILED, reason: { code: LOGIN_REASON_CODE_LIST.HE_LOGIN_FAILED, description: heFailureMsg }});
    }
  }

  const handleWifiStatus = () => {
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_wifi_on, label: HE_LOGIN_EVENTS.he_login_wifi_on });
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_failed, label: HE_LOGIN_EVENTS.he_failed });
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_finish, label: HE_LOGIN_EVENTS.he_finish });
    handleSetWifi(true)
    handleHeLogin();
  }

  const sendEvents = () => {
    const urlPrams = new URLSearchParams(window.location.search);
    const { USER_REDIRECT_FROM } = LANDING_PAGE_EVENTS;
    const lsText = urlPrams.get(LS_TEXT)
    lsText && sendGA4Event({ category: eventCategory.LANDING_PAGE, action: `${USER_REDIRECT_FROM}${lsText}` });
  }

  const isRedirected = () => {
    let urlPrams = new URLSearchParams(window.location.search);
    return !!urlPrams.get('redirected')
  }

  const initHE = (link: string | undefined = undefined) => {
    window.location.href = link ?? heInitUrl;
  }

  const handleSetWifi = useCallback((flag: boolean) => {
    setIsWifiOn(flag)
  }, [])

  const handelReInitHe = useCallback(() => {
    if (isWifiConnected()) {
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_retry_error_wifi_on, label: HE_LOGIN_EVENTS.he_retry_error_wifi_on });
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_failed, label: HE_LOGIN_EVENTS.he_failed });
      sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_finish, label: HE_LOGIN_EVENTS.he_finish });
      setIsWifiOn(false);
      return
    }
    setIsReInitaiting(true)
    initHE()
  }, [])

  return { isHeLogin, isWifiOn, handleSetWifi, handelReInitHe, isReInitaiting }
}

export default useLogin