import { getIsGuestUser } from "../utils/commonUtils";
import { store } from "../Redux";
import { sendGA4Event } from "../services/ga4";
import { isLockedUser } from "./commonHelpers";
import { isAmAccountActive } from "./commonHelpers";
import { VIEW_AM_BALANCE, VIEW_ALL_BAL, BAL_TYPE_AIRTIME, BAL_TYPE_VOICE, BAL_TYPE_DATA, AM_UI_TYPE, VIEW_BESTSELLER_BETA_CODE } from "../data/constants";
import { resetData } from "./commonHelpers";
import { checkIsBetaFeatureAvailable } from "./betaHelper";

export const sendGAEventsForGuestLogin = (type = "") => {
    if (getIsGuestUser()) {
        switch (type) {
            case VIEW_AM_BALANCE:
                sendGA4Event({ category: "Dashboard", action: "g_view_am_balance_clicked" });
                break;
            case VIEW_ALL_BAL:
                sendGA4Event({ category: "Dashboard", action: "g_view_all_balances_clicked" });
                break;
            case BAL_TYPE_AIRTIME:
                sendGA4Event({ category: "Dashboard", action: "g_view_airtime_balance_clicked" });
                break;
            case BAL_TYPE_VOICE:
                sendGA4Event({ category: "Dashboard", action: "g_view_voice_balance_clicked" });
                break;
            case BAL_TYPE_DATA:
                sendGA4Event({ category: "Dashboard", action: "g_view_data_balance_clicked" });
                break;
            default: break;
        }
        resetData();
    }
    return ''
}

export const getAMUiType = () => {
    const enableUnlockPin: boolean = store.getState().config?.launchConfig?.enableUnlockPin;
    const amProfile: any = store.getState()?.home?.amProfile

    if (getIsGuestUser()) {
        return AM_UI_TYPE.GUEST_USER;
    } else if (!amProfile?.userBarred && isAmAccountActive() && !isLockedUser() && !amProfile?.blockedByInvalidPin) {
        return AM_UI_TYPE.NO_BARED_USER;
    } else if (isLockedUser() && enableUnlockPin) {
        return AM_UI_TYPE.AM_LOCKED_USER;
    } else {
        return AM_UI_TYPE.BARED_USER
    }
}


export const isDisplayBestSellerSectionEnbaled = () => {
    const isEnabled = store.getState()?.config?.launchConfig?.dashboardConfig?.bestSellerBundleCardConfig?.enable;
    return isEnabled && checkIsBetaFeatureAvailable(VIEW_BESTSELLER_BETA_CODE);
  }