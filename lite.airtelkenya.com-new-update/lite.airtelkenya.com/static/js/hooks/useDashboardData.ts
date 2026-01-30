import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RootState } from "../Redux";
import { RELOAD } from "../data/globals";
import { sendGA4Event } from "../services/ga4";
import { fetchAmProfile } from "../helpers/commonHelpers";
import { fetchUserAttribute } from "../services/webEngage";
import { callGetUserInfo } from "../Redux/slices/homeSlice";
import { setMaskedAmBalance } from "../Redux/slices/amSlice";
import { setLastReloadTime } from "../Redux/slices/globalSlice";
import { checkValidTimeDifference } from "../helpers/commonHelpers";
import { callFetchTranslations } from "../Redux/slices/translationSlice";
import { fetchGSMBalances } from "../helpers/loginHelper";
import { AM_PROFILE_TIMEOUT, BETA_FEATURES, LANGUAGE_CAPS } from "../data/constants";
import { callBetaService, checkIsBetaFeatureAvailable } from "../helpers/betaHelper";
import { checkUserAttributeEnable, getIsGuestUser, getOpcoDefaultLang, getPhoneNumberFromLs, isAppSettingFeatureEnable } from "../utils/commonUtils";

export const useDashboardData = () => {
  const lastReloadTime = useSelector((state: RootState) => state?.globalStore?.lastReloadTime),
    isAmMasked = useSelector((state: RootState) => state?.amStore?.isAmMasked),
    betaFeatures = useSelector((state: RootState) => state.globalStore.betaFeatures) || [],
    fetchBetaFeaturesFailed = useSelector((state: RootState) => state.globalStore.fetchBetaFeaturesFailed),
    userInfo = useSelector((state: RootState) => state?.home?.userInfo),
    amProfile = useSelector((state: RootState) => state?.home?.amProfile),
    isGuestUser = getIsGuestUser(),
    langOptions = useSelector((state: RootState) => state.config?.launchConfig?.languageConfig?.supportedLanguages || []),
    userAttribute = useSelector((state: RootState) => state.config?.userAttribute),
    enableAMProfile = useSelector((state: RootState) => state.config?.launchConfig?.dashboardConfig?.showAMCard),
    loanConfig = useSelector((state: RootState) => state.config?.launchConfig?.loanConfig);

  const navEntries = performance.getEntriesByType("navigation");
  const dispatch = useDispatch();


  const checkBetaFeatureEligibility = () => {
    if ((!betaFeatures?.length || fetchBetaFeaturesFailed) && !isGuestUser) {
      const payload = {
        callback: () => fetchInitialData()
      }
      callBetaService(payload);
    } else fetchInitialData()
  }

  useEffect(() => {
    checkBetaFeatureEligibility();
    if (!getIsGuestUser() && navEntries.length > 0) {
      const navTiming = navEntries[0] as PerformanceNavigationTiming;
      const reloadTime = navTiming?.unloadEventStart
      if (reloadTime !== lastReloadTime && navTiming.type === RELOAD) {
        dispatch(setLastReloadTime(reloadTime));
        fetchGSMBalances({ fetchLoan: loanConfig?.isEnabled }, true);
        !isAmMasked && dispatch(setMaskedAmBalance(true));
      }
    }
    fetchUserArtibute()
  }, [])

  const fetchUserArtibute = () => {
    if (isGuestUser) {
      sendGA4Event({ category: "dashboard", action: "login_guest_successful" });
      sendGA4Event({ category: "dashboard", action: "g_home_Screen_loaded" });
    } else {
      sendGA4Event({ category: "dashboard", action: "home_screen_loaded" });
      if (amProfile?.userBarred)
        sendGA4Event({ category: "dashboard", action: "pinlocked_homescr_viewed" });
      if (!userAttribute && checkUserAttributeEnable())
        fetchUserAttribute();
    }
  }

  const fetchAMProfileAllowed = () => {
    return enableAMProfile && (!amProfile?.timeStamp || (!!amProfile?.timeStamp && checkValidTimeDifference(amProfile?.timeStamp, AM_PROFILE_TIMEOUT))) && !isGuestUser;
  }

  const fetchUserInfoAllowed = () => {
    return (!userInfo?.timeStamp || (!!userInfo?.timeStamp && checkValidTimeDifference(userInfo?.timeStamp, AM_PROFILE_TIMEOUT))) && !isGuestUser;
  }

  const isFetchingTranslationAllowed = (response: any) => {
    const userLang = response?.result?.userConfig?.userLanguage;
    return userLang && userLang !== getOpcoDefaultLang() && isAppSettingFeatureEnable(LANGUAGE_CAPS) && checkIsBetaFeatureAvailable(BETA_FEATURES.LANGUAGE) && langOptions?.length > 1;
  }

  const fetchInitialData = () => {
    let userInfoPayload = {
      data: { msisdn: getPhoneNumberFromLs() },
      hideLoader: true,
      callback: function (response: any = {}) {
        if (isFetchingTranslationAllowed(response)) {
          dispatch(callFetchTranslations({
            progressCallback: () => { },
            successCallback: () => { },
            errorCallback: () => { },
            hideLoader: true
          }));
        }
      }
    };
    if (fetchAMProfileAllowed()) fetchAmProfile();
    if (fetchUserInfoAllowed()) dispatch(callGetUserInfo(userInfoPayload));
  }

  return checkBetaFeatureEligibility
}