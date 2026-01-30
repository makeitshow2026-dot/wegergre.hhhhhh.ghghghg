import React, { useEffect, useState, lazy } from "react";
import { useNavigate } from "react-router-dom";

import { RootState } from "../../Redux";
import { Login } from "./components/Login";
import { sendGA4Event } from "../../services/ga4";
import BackButton from "../../components/BackButton";
import { useDispatch, useSelector } from "react-redux";
import { HOME_PAGE, LOGIN_ROUTE } from "../../routes/routeConstants";
import { getSecureSMSToken } from "../../helpers/loginHelper"
import { callCheckGSMBalance } from "../../Redux/slices/balanceSlice";
import { updateAddtoHomePopToggle } from "../../helpers/commonHelpers";
import { deletePhoneNumberFromLs, getAuthTokenFromLs, getPhoneNumberFromLs } from "../../utils/commonUtils";
import { createCheckGSMBalancePayload } from "../BalanceV2/config/balancePayloads";
import useDetectFieldIsInFocus from "../../hooks/useDetectFieldIsInFocus";
import BrowserSuported from "../../components/BrowserSupported";
const LoginOTP = lazy(() => import("./components/LoginOTP"));
const SecureSms = lazy(() => import("../SecureSms"));

//decides which screen to be rendered in the login flow
const LoginFlow = () => {
  const loanConfig = useSelector((state: RootState) => state.config?.launchConfig?.loanConfig);
  const [doShowOTPScreen, setDoShowOTPScreen] = useState<boolean>(false),
    [OTPId, setOTPId] = useState<string>(""),
    [doShowSecureSmsScreen, setDoShowSecureSmsScreen] = useState<boolean>(false),
    [secureToken, setSecureToken] = useState<string>(""),
    [shortHand, setShortHand] = useState<string>(""),
    [secureSmsError, setSecureSmsError] = useState<string>(""),
    [secureSmsErrCode, setSecureSmsErrCode] = useState<number | null>(null),
    navigate = useNavigate(),
    dispatch = useDispatch();
  const isKeyboardOpen = useDetectFieldIsInFocus();
  const loggedInNumber = getPhoneNumberFromLs();

  useEffect(() => {
    if (loggedInNumber && getAuthTokenFromLs()) {
      navigate(HOME_PAGE, { state: { from: LOGIN_ROUTE }, replace: true });
    } else if(loggedInNumber) deletePhoneNumberFromLs()
    updateAddtoHomePopToggle(false);
  }, []);

  useEffect(() => {
    if (!doShowSecureSmsScreen)
      setSecureSmsErrCode(null);
  }, [doShowSecureSmsScreen]);

  function handleBack() {
    setDoShowOTPScreen(false);
    sendGA4Event({ category: "login", action: "navigate_to_msisdn_page" });
  }

  function fetchGSMBalances() {
    dispatch(
      callCheckGSMBalance(createCheckGSMBalancePayload({ msisdn: loggedInNumber, fetchLoan: loanConfig?.isEnabled }, true))
    );
  }

  const handleOtpFlowSuccess = () => {
    fetchGSMBalances();
    navigate(HOME_PAGE, { state: { from: LOGIN_ROUTE }, replace: true });
  };

  function sendSecureSmsToken() {
    getSecureSMSToken(loggedInNumber, setSecureToken, setShortHand, setDoShowSecureSmsScreen, setSecureSmsErrCode, setSecureSmsError);
  }

  const handleCloseSecureSmsModal = () => {
    setDoShowSecureSmsScreen(false)
  }

  return (
    <div style={{ backgroundPosition: 'center center' }} className={`login-page bg-backgroundColor h-[100vh] max-w-full`}>
      <div
        className={`font-['Tondo'] login-container h-[100vh] px-20 ${doShowOTPScreen ? "pt-20" : "pt-30"}`}
      >
        <div className="relative z-1 phoneNumber_wrap">
          {doShowOTPScreen && (
            <>
              <BackButton parentFunc={handleBack} />
              <LoginOTP
                otpId={OTPId}
                setOtpId={setOTPId}
                parentFunc={handleOtpFlowSuccess}
              />
            </>
          )}
          {!doShowOTPScreen && (
            <Login setDoShowOTPScreen={setDoShowOTPScreen} setOTPId={setOTPId} sendSecureSmsToken={sendSecureSmsToken} secureSmsError={secureSmsError} />
          )}
          {doShowSecureSmsScreen && !doShowOTPScreen ?
            <SecureSms closeSecureSms={handleCloseSecureSmsModal} shortHand={shortHand} secureToken={secureToken} sendSecureSmsToken={sendSecureSmsToken} setOTPId={setOTPId} setDoShowOTPScreen={setDoShowOTPScreen} setApiErrorMsg={() => { }} errorCode={secureSmsErrCode} />
            :
            null
          }
          {!isKeyboardOpen ?
            <div className="browser-list fixed bottom-0 left-0 right-0 height-530:static height-530:mt-20"> <BrowserSuported isDashboardScreen={false} /></div>
            :
            null
          }
        </div>
      </div>
    </div>
  );
};

export default React.memo(LoginFlow);