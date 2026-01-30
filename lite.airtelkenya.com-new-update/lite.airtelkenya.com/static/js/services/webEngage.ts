import { getBundleWithNearestExpiry } from "../helpers/commonHelpers";
import { store } from "../Redux";
import { getUserAttribute } from "../Redux/slices/configSlice";
import { checkUserAttributeEnable, getPhoneNumberFromLs } from "../utils/commonUtils";
import {
  WEB_ENGAGE_PHONE,
  WEB_ENGAGE_OPCO,
  WEB_ENGAGE_LITE_AIRTIME_BALANCE,
  WEB_ENGAGE_LITE_DATA_BALANCE,
  WEB_ENGAGE_LITE_SMS_BALANCE,
  WEB_ENGAGE_LITE_VOICE_BALANCE_ONNET,
  WEB_ENGAGE_LITE_VOICE_BALANCE_OFFNET,
  WEB_ENGAGE_IS_LOW_AIRTIME_BALANCE,
  WEB_ENGAGE_IS_LOW_DATA_BALANCE,
  WEB_ENGAGE_IS_LOW_SMS_BALANCE,
  WEB_ENGAGE_IS_LOW_VOICE_BALANCE,
  WEB_ENGAGE_LITE_BUNDLE_PRICE,
  WEB_ENGAGE_LITE_BUNDLE_VALIDITY,
  WEB_ENGAGE_LITE_BUNDLETYPE_BUNDLENAME,
  WEB_ENGAGE_LITE_BUNDLETYPE_PRODCODE
} from "../data/webEngageConstants";

const getWebEngage = () => (window as any).webengage;

export function webEngageUserLogin(userAttribute: string = "") {
  const webengage = getWebEngage();
  webengage.user.login(userAttribute);
  webengage.user.setAttribute(WEB_ENGAGE_PHONE, userAttribute);
  webengage.user.setAttribute(WEB_ENGAGE_OPCO, process.env.REACT_APP_OPCO);
}

export function webEngageUserLogout() {
  const webengage = getWebEngage();
  webengage.user.logout();
}

export function webEngageSetUserAttribute(eventName: string = "", eventData: any) {
  const webengage = getWebEngage();
  if (checkUserAttributeEnable())
    webengage.user.setAttribute(eventName, eventData);
}

export function fetchUserAttribute() {
  const payload = {
    data: {
      msisdn: getPhoneNumberFromLs(),
      showVIP: true
    },
    callback: (msisdnCorrelationId: string) => {
      webEngageUserLogin(msisdnCorrelationId);
      webEngageMinBalanceEvents();
      webEngageBalanceEvents();
      webEngageExpiryBundleAttribute();
      webEngageBundleUserAttribute();
    }
  };
  store.dispatch(getUserAttribute(payload));
}

export function webEngageBalanceEvents() {
  const balance = store.getState()?.balance?.balance ?? {};
  const balanceAttributes = {
    [WEB_ENGAGE_LITE_AIRTIME_BALANCE]: +(balance?.airtimeBal?.value ?? 0),
    [WEB_ENGAGE_LITE_DATA_BALANCE]: +(balance?.dataBal?.value ?? 0),
    [WEB_ENGAGE_LITE_SMS_BALANCE]: +(balance?.smsBal?.value ?? 0),
    [WEB_ENGAGE_LITE_VOICE_BALANCE_ONNET]: +(balance?.voiceBal?.onnet?.total ?? 0),
    [WEB_ENGAGE_LITE_VOICE_BALANCE_OFFNET]: +(balance?.voiceBal?.offnet?.total ?? 0)
  };

  Object.entries(balanceAttributes).forEach(([key, value]) => {
    webEngageSetUserAttribute(key, value);
  });
}

export function webEngageMinBalanceEvents() {
  const balance = store.getState()?.balance?.balance ?? {};
  const webEngageLimits = store.getState()?.config?.launchConfig?.webEngageLimits ?? {};

  if (!balance.refreshGsmBal) {
    const minBalanceChecks = [
      { value: +(balance?.airtimeBal?.total ?? 0), attribute: WEB_ENGAGE_IS_LOW_AIRTIME_BALANCE },
      { value: +(balance?.dataBal?.value ?? 0), attribute: WEB_ENGAGE_IS_LOW_DATA_BALANCE },
      { value: +(balance?.smsBal?.value ?? 0), attribute: WEB_ENGAGE_IS_LOW_SMS_BALANCE },
      { value: +(balance?.voiceBal?.offnet?.value ?? 0), attribute: WEB_ENGAGE_IS_LOW_VOICE_BALANCE },
      { value: +(balance?.voiceBal?.onnet?.value ?? 0), attribute: WEB_ENGAGE_IS_LOW_VOICE_BALANCE }
    ];

    minBalanceChecks.forEach(({ value, attribute }) => {
      if (value < webEngageLimits.minAirtimeBalance) {
        webEngageSetUserAttribute(attribute, true);
      }
    });
  }
}

export function webEngageBundleUserAttribute() {
  const bundlebyCategory = store.getState()?.balance?.balance?.bundlebyCategory ?? {};
  const bundleTypes = ['data', 'voice', 'sms'];

  bundleTypes.forEach(type => {
    const bundles = bundlebyCategory[`${type}Bundle`]?.allBundles;
    if (bundles?.length) {
      webEngageSetUserAttribute(`lite_${type}_bundlename`, bundles);
    }
  });
}

export function webEngageExpiryBundleAttribute() {
  const activePacks = store.getState()?.balance?.balance?.activePacks ?? [];
  if (activePacks.length) {
    const nearestExpiryPack = getBundleWithNearestExpiry(activePacks);
    const expiryAttributes = {
      [WEB_ENGAGE_LITE_BUNDLE_PRICE]: nearestExpiryPack.total,
      [WEB_ENGAGE_LITE_BUNDLE_VALIDITY]: nearestExpiryPack.expiry,
      [WEB_ENGAGE_LITE_BUNDLETYPE_BUNDLENAME]: nearestExpiryPack.title,
      [WEB_ENGAGE_LITE_BUNDLETYPE_PRODCODE]: true
    };
    Object.entries(expiryAttributes).forEach(([key, value]) => {
      webEngageSetUserAttribute(key, value);
    });
  }
}