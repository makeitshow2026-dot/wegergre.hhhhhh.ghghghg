import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { checkPathToResetData, isDesktopViewEnable } from "../utils/commonUtils";
import { clearStore } from "../Redux/actions";
import { removeSessionStorage } from "../utils/localStorage";
import { HE_LAUNCH_CONFIG_SESSION_KEY } from "../data/constants";

const useClearStore = () => {
  const dispatch = useDispatch()
  const isDesktopMode = isDesktopViewEnable();

  const isRedirected = () => {
    let urlPrams = new URLSearchParams(window.location.search);
    return !!urlPrams.get('redirected')
  }

  useEffect(() => {
    if (!isRedirected() && (!isDesktopMode || checkPathToResetData())) {
      removeSessionStorage(HE_LAUNCH_CONFIG_SESSION_KEY)
      dispatch(clearStore())
    }
  }, [window.location.pathname])
}

export default useClearStore