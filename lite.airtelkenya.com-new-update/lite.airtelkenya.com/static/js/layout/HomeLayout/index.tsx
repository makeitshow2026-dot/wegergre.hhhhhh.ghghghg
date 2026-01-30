import React, { useEffect, lazy } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { RootState } from "../../Redux";
import { setOfflinePopupFlag, setOnline, updateIsSmallDevice } from "../../Redux/slices/globalSlice";
import Loader from "../../components/Loader";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { checkIos, checkSmallDevice, getAuthTokenFromLs, getOfflinePopupFlag, handleConditionalLogout, handleLogout, isDesktopViewEnable, isNonBetaScreen } from "../../utils/commonUtils";

import { getText } from "../../helpers/translateHelper";
import { useTranslations } from "../../hooks/useTranslations";
import { V2 } from "../../data/constants";
import useLockScrollOnInputFocus from "../../hooks/useLockScrollOnInputFocus";
import useDelayedFunction from "../../hooks/useDelayedFunction";
import { callFetchTransactionsFailed, setMaskedAmBalance, setMaskedAmTransaction } from "../../Redux/slices/amSlice";
import { useIdle } from "../../hooks/useIdleTimer";
import { APP_SETTINGS_ROUTE, HOME_PAGE, SUCCESS_V2 } from "../../routes/routeConstants";
import ErrorBoundaryUI from "../../components/ErrorBoundary/ErrorBoundaryUI";
import { callFetchTranslations } from "../../Redux/slices/translationSlice";
import { callLaunchConfigApi } from "../../Redux/slices/configSlice";
import RenderIosAthsScreen from "../../components/ShowIOSAuthScreen";
import AddToHomePopup from "../../components/AddToHomePopUp";
import NoInternetModal from "../../components/NoInternetModal/NoInternetModal";
import OfflineStripComponent from "../../components/OfflineStripComponent/OfflineStripComponent";
import { checkIsBetaFeatureAvailable } from "../../helpers/betaHelper";
import { getNoOfPreviousRoute, toggleShowIOSScreenStatus } from "../../helpers/commonHelpers";
import useDarkMode from "../../hooks/useDarkMode";
import icons from "../../config/icons";
import useClearStore from "../../hooks/useClearStore";
import HePageLoadder from "../../components/HePageLoader";
import { updateUserConfig } from "../../helpers/userInfoHelper";
import SEOComponent from "../../components/SEOComponent/SEOComponent";
import { getParamValue } from "../../features/PaymentGatewayCard/utils";
import { useResponsiveMode } from "../../hooks/useResponsiveMode";
import { TXN_ID } from "../../features/PaymentGatewayCard/constant";
import { useSvgSprite } from "../../hooks/useSVGSprite";

// import BlockWebAccess from "../../features/BlockWebAccess";
const BlockWebAccess = lazy(() => import("../../features/BlockWebAccess"));

interface Props {
  children: any;
}

const HomeLayout: React.FC<Props> = (props) => {
  useClearStore();
  useSvgSprite();
  const isAmMasked = useSelector((state: RootState) => state?.balance?.balance?.isAmMasked),
    amUnmaskedTimeStamp = useSelector((state: RootState) => state.amStore.amUnmaskedTimeStamp),
    isAMTranscationMasked = useSelector((state: RootState) => state.amStore.isAMTranscationMasked),
    amTransactionTimestamp = useSelector((state: RootState) => state.amStore.amTransactionTimestamp),
    isOnline = useSelector((state: RootState) => state?.globalStore?.isOnline),
    offlinePopupFlag = useSelector((state: RootState) => state?.globalStore?.offlinePopupFlag),
    { isEnable = false, betaCode = '' } = useSelector((state: RootState) => state?.config?.launchConfig?.offlineConfig) ?? {},
    isSmallDevice = useSelector((state: RootState) => state.globalStore?.isSmallDevice),

    launchConfig = useSelector((state: RootState) => state.config.launchConfig) || {},
    apiError = useSelector((state: RootState) => state.globalStore.apiError),

    version = launchConfig.version,
    autoLogout = launchConfig.autoLogout,
    navigate = useNavigate(),
    dispatch = useDispatch(),
    location = useLocation(),
    { translationsAreInit } = useTranslations(),
    openAddToHomePopUp = useSelector((state: RootState) => state.globalStore?.openAddToHomePopUp),
    addToHomeFirstSession = useSelector((state: RootState) => state.home?.userInfo?.userConfig?.addToHomeFirstSession),
    windowObj: any = window;

  useResponsiveMode("root");
  // useTranslations();
  useOnlineStatus();
  useLockScrollOnInputFocus();
  useDarkMode(true);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (getAuthTokenFromLs() && process.env.NODE_ENV === "production" && autoLogout) {
          handleConditionalLogout(navigate, triggerLogout)
        }
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange, false);
    windowObj?.webengage?.init(process.env.REACT_APP_WEBENGAGE_ID);
    return (() => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    })
  }, []);

  useEffect(() => {
    if (!!windowObj?.navigator?.onLine) {
      dispatch(setOnline(true));
    }
  }, [windowObj.navigator.onLine])

  useEffect(() => {
    if (!isAmMasked) {
    }
  }, [isAmMasked])

  useEffect(() => {
    const updateConfig = () => {
      addToHomeFirstSession && updateUserConfig({ addToHomeFirstSession: false }, () => { }, () => { }, false, true);
    }

    window.addEventListener('beforeunload', updateConfig);

    return () => {
      window.removeEventListener('beforeunload', updateConfig);
    }
  }, [addToHomeFirstSession])

  useEffect(() => {
    if (isSmallDevice === null)
      dispatch(updateIsSmallDevice(checkSmallDevice()));
  }, [isSmallDevice])

  const triggerLogout = () => {
    handleLogout(navigate)
  }

  const handleIdle = () => {
    if (window.location.pathname !== "/" && getAuthTokenFromLs()) {
      handleConditionalLogout(navigate, triggerLogout)
    }
  };

  function refreshFunc() {
    if (apiError?.errorBy?.includes("launch-config"))
      dispatch(callLaunchConfigApi({}));
    else
      dispatch(callFetchTranslations({}));
  }

  useDelayedFunction(1000 * 60 * 5, amUnmaskedTimeStamp, () => dispatch(setMaskedAmBalance(true)), isAmMasked);
  useDelayedFunction(1000 * 60 * 5, amTransactionTimestamp, () => { dispatch(setMaskedAmTransaction(true)); dispatch(callFetchTransactionsFailed({})) }, isAMTranscationMasked);
  useIdle({ onIdle: handleIdle });

  const handleClose = (isCloseClicked = false) => {
    const { pathname = '', state = {} } = location;
    if (pathname === APP_SETTINGS_ROUTE) {
      handleConditionalLogout(navigate, triggerLogout)
    } else if (pathname === SUCCESS_V2) {
      if (!!getParamValue(TXN_ID)) {
        navigate(HOME_PAGE, { replace: true })
      } else {
        const noOfRoute = getNoOfPreviousRoute(state?.type)
        navigate(noOfRoute)
      }
      !isCloseClicked && checkIos() && toggleShowIOSScreenStatus(true);
    }
  }

  const handleCloseNoInternetModal = () => {
    if (getOfflinePopupFlag()) {
      navigate(HOME_PAGE, { replace: true })
    } else {
      dispatch(setOfflinePopupFlag(false))
    }
  }

  const isNoInternetModalFlag = () => {
    return !isOnline && isEnable && (isNonBetaScreen() || checkIsBetaFeatureAvailable(betaCode)) && (getOfflinePopupFlag() || offlinePopupFlag)
  }
  return (
    <>
      <SEOComponent />
      <div className={`layout-container relative bg-backgroundColor w-[100vw] ${version === V2 ? "h-full" : "overflow-y-hidden bg-primaryBlack h-[100svh]"} `}>
        {!isOnline && isEnable ? <OfflineStripComponent /> : null}
        {translationsAreInit ? <>
          {!isDesktopViewEnable() ? <BlockWebAccess /> : props.children}
          <div className="block-landscape hidden bg-black w-[100vw] h-[100vh] fixed top-0 bottom-0 right-0 left-0">
            <div className="landscape-text text-white font-bold flex justify-center items-center h-full text-center flex-col">
              <div className="icon mb-30">
                <img src={icons.blockIcon} alt="block-icon" />
              </div>
              {getText("LANDSCAPE_MODE_MESSAGE1")}<br /> {getText("LANDSCAPE_MODE_MESSAGE2")}
            </div>
          </div></> : <HePageLoadder />
        }

        {
          !!apiError?.isApiError &&
          < ErrorBoundaryUI refreshFunc={refreshFunc} />
        }
         <Loader />
        <AddToHomePopup isOpen={openAddToHomePopUp} onClose={handleClose} from={location.pathname} />
        <RenderIosAthsScreen />
        {isNoInternetModalFlag() ? <NoInternetModal handleRefresh={handleCloseNoInternetModal} /> : null}
      </div >
    </>
  )
}

export default HomeLayout;