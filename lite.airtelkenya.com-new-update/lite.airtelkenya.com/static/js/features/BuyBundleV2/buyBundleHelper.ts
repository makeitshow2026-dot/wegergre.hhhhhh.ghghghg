import { getText } from "../../helpers/translateHelper";
import { AIRTEL_MONEY_PUSH, AIRTIME_CAPS, FAILURE_EVENT, PAY_OPTION_AIRTEL_MONEY, SHOW_SMARTDATA, SUCCESS, SUCCESS_EVENT, headings } from "../../data/constants";
import { IPaymentOptionsLocData } from "../../config/commonInterfaces";
import { sendGA4Event } from "../../services/ga4";
import { getBundleEvent } from "../../helpers/bundleHelper";
import { getIsGuestUser, isDualCurrency } from "../../utils/commonUtils";
import { BUY_BUNDLE_EVENTS } from "../../data/events";
import { Pack } from "./interface";
import { store } from "../../Redux";
import { GLOBAL } from "../../data/globals";
import { checkIsBetaFeatureAvailable } from "../../helpers/betaHelper";
import { sendBuyBundleEvent } from "../../helpers/eventHelper";

/**
 * Function to combine different benefits
 * @param packsData bundle pack object
 */
export function parseBenefitMsg(packsData: any) {
  let benefitArr = [];
  if ((packsData?.data && packsData?.dataUnit) || packsData?.dataBenefit)
    benefitArr.push({
      value: packsData?.data ?? packsData?.dataBenefit,
      unit: packsData?.dataUnit ?? packsData?.dataBenefitUnit
    });
  if ((packsData?.voice && packsData?.voiceUnit) || packsData?.voiceBenefit)
    benefitArr.push({
      value: packsData?.voice ?? packsData?.voiceBenefit,
      unit: packsData?.voiceUnit?.substring(0, 3) ?? packsData?.voiceBenefitUnit?.substring(0, 3)
    });
  if (packsData?.smsCount || packsData?.smsBenefit)
    benefitArr.push({
      value: packsData?.smsCount ?? packsData?.smsBenefit,
      unit: getText(headings.SMS)
    });

  return benefitArr;
}

function triggerEvent(event: string, currency: string = ""): void {
  const action = isDualCurrency() ? `${event}_${currency}` : event;
  sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action });
}

export function sendBuyBundleSuccessEvents(locData: IPaymentOptionsLocData, payer: string, payee: string) {
  const isGuestUser = getIsGuestUser();
  const currency = locData?.data?.currency?.toLowerCase();
  let event = "";
  sendBuyBundleEvent(SUCCESS);
  if (isGuestUser)
    sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: BUY_BUNDLE_EVENTS.GUEST_PAYMENT_SUCCESSDUL });
  switch (locData?.data?.paymentMode) {
    case PAY_OPTION_AIRTEL_MONEY:
      event = BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL_AM
      triggerEvent(event, currency);
      break;
    case AIRTEL_MONEY_PUSH:
      if (isGuestUser) {
        event = BUY_BUNDLE_EVENTS.GUEST_PAYMENT_SUCCESSFUL_AM
        triggerEvent(event, currency);
      }
      break;
    case AIRTIME_CAPS:
      event = isGuestUser ? BUY_BUNDLE_EVENTS.GUEST_PAYMENT_SUCCESSFUL_AIRTIME : BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL_AIRTIME;
      triggerEvent(event, currency);
      break;
    default:
      sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: isGuestUser ? BUY_BUNDLE_EVENTS.GUEST_PAYMENT_SUCCESSFUL_MPESA : BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL_MPESA });
      break;
  }
  if (!isGuestUser) {
    sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL });
    sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: payer === payee ? BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL_SELF : BUY_BUNDLE_EVENTS.PAYMENT_SUCCESSFUL_OTHERS });
    sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: getBundleEvent(SUCCESS_EVENT, locData) });
  }
}

export function sendBuyBundleFailureEvents(locData: IPaymentOptionsLocData) {
  const isGuestUser = getIsGuestUser();
  const currency = locData?.data?.currency?.toLowerCase();
  let event = "";
  if (isGuestUser)
    sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: BUY_BUNDLE_EVENTS.GUEST_PAYMENT_FAILED })
  switch (locData?.data?.paymentMode) {
    case PAY_OPTION_AIRTEL_MONEY:
      event = BUY_BUNDLE_EVENTS.PAYMENT_FAILED_AM
      triggerEvent(event, currency);
      break;
    case AIRTIME_CAPS:
      event = BUY_BUNDLE_EVENTS.PAYMENT_FAILED_AIRTIME
      triggerEvent(event, currency);
      break;
    default:
      sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: isGuestUser ? BUY_BUNDLE_EVENTS.GUEST_PAYMENT_FAILED_MPESA : BUY_BUNDLE_EVENTS.PAYMENT_FAILED_MPESA });
      break;
  }
  sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: BUY_BUNDLE_EVENTS.PAYMENT_FAILED });
  sendGA4Event({ category: BUY_BUNDLE_EVENTS.BUY_BUNDLE, action: getBundleEvent(FAILURE_EVENT, locData) });
}

export const checkMicrositeBannerEnable = (bundle: Pack) => {
  const buyBundleConfig = store.getState().config?.launchConfig?.buyBundleConfig ?? {},
    { microSiteConfig } = buyBundleConfig ?? {};
  if (!microSiteConfig?.enableBanner ||
    !checkIsBetaFeatureAvailable(microSiteConfig?.betaCode)) return false;
  if (!bundle?.additionalAttributes?.length) return false;
  const showSmartData = bundle.additionalAttributes.some(
    (item) => item?.name === SHOW_SMARTDATA && item?.value === GLOBAL.YES_TEXT_SHORT
  );
  return showSmartData;
};