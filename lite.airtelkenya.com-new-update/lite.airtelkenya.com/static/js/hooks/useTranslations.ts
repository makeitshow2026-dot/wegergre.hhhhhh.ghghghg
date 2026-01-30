import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../Redux";
import { callFetchTranslations } from "../Redux/slices/translationSlice";
import { fallbackTranslationCount } from "../data/constants";
import { LOG_OUT, LOGIN_ROUTE } from "../routes/routeConstants";
import { isDesktopViewEnable } from "../utils/commonUtils";

/**
 * This hook fetches translations and returns 'loading' status of fetched translations.
 * Only fetches translations if they dont already exist or when logged out tries to refresh them.
 */
export const useTranslations = () => {
  const [translationsAreInit, setTranslationsAreInit] = useState<boolean | null>(null);
  const translationCount = useSelector((state: RootState) => state?.translationStore?.count) ?? 0;

  const dispatch = useDispatch();
  const isFetchTransalationNotAllow = (window?.location?.pathname === '/' || window?.location?.pathname === LOG_OUT || window?.location?.pathname === LOGIN_ROUTE)

  useEffect(() => {
    const alreadyExists = checkAlreadyExists(translationCount);
    setTranslationsAreInit(alreadyExists)
    if (!alreadyExists && (!isDesktopViewEnable() || !isFetchTransalationNotAllow)) {
      fetchTranslations();
    }
    if (!isDesktopViewEnable() || isFetchTransalationNotAllow)
      setTranslationsAreInit(true)
  }, [window.location.pathname, translationCount])

  const fetchTranslations = () => dispatch(callFetchTranslations({
    successCallback: () => {
      setTranslationsAreInit(true);
    },
    errorCallback: () => {
      setTranslationsAreInit(true);
    },
  }));

  return { translationsAreInit: !!translationsAreInit };
}

/**
 * Check translation already exists.
 * Its considered initialized if it contains more translations than fallback.
 * @param translationStore 
 * @returns true if init, else false
 */
function checkAlreadyExists(count: number): boolean {
  return count > fallbackTranslationCount;
}