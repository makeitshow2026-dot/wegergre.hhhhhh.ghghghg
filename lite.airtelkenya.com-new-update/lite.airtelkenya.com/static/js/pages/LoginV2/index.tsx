import { useCallback } from "react";
import LoginFlow from "../../features/login1";
import useLogin from "../../hooks/loginPage/useLogin";
import WifiModal from "../../features/login1/WifiModal";
import HePageLoader from "../../components/HePageLoader";
import { sendGA4Event } from "../../services/ga4";
import { eventCategory, HE_LOGIN_EVENTS, LOGIN_REASON_CODE_LIST, LOGIN_REASON_DESC_LIST } from "../../data/events";
import { sendLoginTCREvents } from "../../helpers/eventHelper";
import { LOGIN_EVENT_TYPES, LOGIN_PHASE, LOGIN_TYPES } from "../../data/globals";

const HELogin = () => {
  const { isHeLogin, isWifiOn, handleSetWifi, handelReInitHe, isReInitaiting } = useLogin();

  const handleCloseWifiModal = useCallback(() => {
    handleSetWifi(false);
  }, [])

  const handleRefreshClick = useCallback(() => {
    handelReInitHe();
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_login_init, label: HE_LOGIN_EVENTS.he_login_init });
    sendLoginTCREvents({ eventType: LOGIN_EVENT_TYPES.LOGIN_INITIATED, loginType: LOGIN_TYPES.HE, status: LOGIN_PHASE.INITIATED, reason: { code: LOGIN_REASON_CODE_LIST.HE_LOGIN_INITIATED, description: LOGIN_REASON_DESC_LIST.HE_LOGIN_INITIATED } });
  }, [])

  return (
    <div className="he-login-container h-[100vh] bg-white">
      {
        isHeLogin ? <HePageLoader /> : <LoginFlow />
      }
      {
        isWifiOn ? <WifiModal handleClick={handleRefreshClick} handleClose={handleCloseWifiModal} isLoading={isReInitaiting} /> : null
      }

    </div >
  )
}

export default HELogin;