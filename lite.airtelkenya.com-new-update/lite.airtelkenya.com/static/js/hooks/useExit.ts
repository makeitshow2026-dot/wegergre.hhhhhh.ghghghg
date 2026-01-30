import { useCallback, useEffect, useRef, useState } from "react";

import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

import { RootState } from "../Redux";
import { LOGIN_ROUTE } from "../routes/routeConstants";
import { isAddToHomeFeatureEnabled, showAddToHomePopUp } from "../utils/commonUtils";
import { updateAddtoHomePopToggle } from "../helpers/commonHelpers";

const useExit = () => {
  const launchConfig = useSelector((state: RootState) => state.config.launchConfig);
  const showRef = useRef({ isAddtoHomePopupShow: true, isPushStateDone: true });

  const isAddToHomeEnabled = isAddToHomeFeatureEnabled();

  const [exitFlag, setExitFlag] = useState(false);
  const locData = useLocation();

  useEffect(() => {
    if (locData?.state?.from === LOGIN_ROUTE && showRef.current.isPushStateDone) {
      showRef.current.isPushStateDone = false
      window.history.pushState({}, document.title, window.location.href);
    }

    const onBackButtonEvent = (e: any) => {
      if (showRef.current.isAddtoHomePopupShow && isAddToHomeEnabled && showAddToHomePopUp()) {
        updateAddtoHomePopToggle(true);
        showRef.current.isAddtoHomePopupShow = false;
        window.history.pushState({}, document.title, window.location.href);
      } else if (launchConfig.showExitPopup) {
        setExitFlag(true)
      }
    }

    window.addEventListener('popstate', onBackButtonEvent);
    return () => {
      window.removeEventListener('popstate', onBackButtonEvent);
    }
  }, [isAddToHomeEnabled]);

  const handleExitFlag = useCallback(() => {
    setExitFlag(false)
  }, [])

  return { exitFlag, handleExitFlag }
}

export default useExit