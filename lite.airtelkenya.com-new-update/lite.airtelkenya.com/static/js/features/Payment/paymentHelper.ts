import { Dispatch } from "react";

import { AnyAction } from "@reduxjs/toolkit";
import { NavigateFunction } from "react-router-dom";

import { store } from "../../Redux";
import { callProcessTxnV2 } from "../../Redux/slices/globalSlice";
import { callCheckAMBalance, callCheckGSMBalance } from "../../Redux/slices/balanceSlice";

import { IPaymentOptionsLocData } from "../../config/commonInterfaces";
import { AIRTEL_MONEY, PREPAID_RECHARGE, RECHARGE_SERVICE, errors, headings, PAY_OPTION_AIRTEL_MONEY, errorCodes, PREPAID_BUNDLES, PREPAID_BUY_BUNDLES, FAILED } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import { FAILED_V2, PAYMENT_METHODS_ROUTE, REPAY_AIRTIME_LOAN, SUCCESS_V2, buyBundle } from "../../routes/routeConstants";
import { sendGA4Event } from "../../services/ga4";
import { getIsGuestUser, getPhoneNumberFromLs, isDualCurrency, parseMsisdn, selfUser } from "../../utils/commonUtils";
import { createCheckGSMBalancePayload } from "../BalanceV2/config/balancePayloads";
import { sendBuyBundleSuccessEvents, sendBuyBundleFailureEvents } from "../BuyBundleV2/buyBundleHelper";
import { getLoanRepaySuccessMsg, isLoanFeatureEnable, triggerAirtimeFullAndPartialLoanEvents } from "../../utils/loanDetails";
import { BUY_AIRTIME_EVENTS } from "../../data/events";
import { LOAN_EVENTS } from "../../data/eventActions";
import { SUCCESS_MSGS } from "../../data/successMsgs";
import { sendBuyBundleEvent } from "../../helpers/eventHelper";
import { TZ } from "../../data/globals";

export const getTxnTypeForPayOptions = (from: IPaymentOptionsLocData["from"]) => {
  if (from === buyBundle.BUNDLE_MENU)
    return PREPAID_BUNDLES;
  else
    return PREPAID_RECHARGE
}

export const fromAirtimeLoanScreen = (from: string = "") => {
  return from === REPAY_AIRTIME_LOAN
}

export function buyAirtimeViaAM(pin: string, locData: IPaymentOptionsLocData, navigate: NavigateFunction, dispatch: Dispatch<AnyAction>, isAmMasked: boolean) {
  const invalidAMPinStatuses = store?.getState()?.config?.basicConfig?.invalidAMPinStatuses;
  const loggedInNumber = getPhoneNumberFromLs() || "";
  const recipientMsisdn = parseMsisdn(locData.data.msisdn);
  const isSelf = selfUser(locData?.data?.msisdn)
  const currency = locData?.data?.currency?.toLowerCase();
  const AIRTIME_LOAN_EVENTS = LOAN_EVENTS[TZ];
  const isFromAirtimeLoanScreen = fromAirtimeLoanScreen(locData?.from);
  let type = isFromAirtimeLoanScreen ? REPAY_AIRTIME_LOAN : PAYMENT_METHODS_ROUTE;
  const payload = {
    data: {
      provider: RECHARGE_SERVICE,
      pin: pin,
      recipientMsisdn: recipientMsisdn,
      amount: "" + locData.data.amount, //type conversion
      requestingMsisdn: loggedInNumber,
      transactionType: PREPAID_RECHARGE,
      paymentMode: AIRTEL_MONEY,
      currency: locData?.data?.currency,
      units: locData?.data?.otherAmount,
      vendorId: isSelf ? locData?.data?.vendorId : undefined,
      loanAmountPending: isSelf ? locData?.data?.amountPending : undefined,
      tkn: locData?.data?.tkn
    },

    successCallback: (response: any) => {
      response.totalAmount = locData?.data?.amount;
      response.currency = locData?.data?.currency;
      response.units = locData?.data?.otherAmount;

      let successInformation, extraInformation, loanSummaryFields = {};

      if (isSelf) {
        if (locData?.data?.amountPending) {
          const successData = getLoanRepaySuccessMsg(locData?.from, response, locData)
          successInformation = successData?.successInformation
          extraInformation = successData?.extraInformation
          loanSummaryFields = successData?.loanSummaryFields
        } else {
          successInformation = getText(SUCCESS_MSGS.BUY_AIRTIME_FOR_SELF_SUCCESS_MSG, response.currency, response.totalAmount, recipientMsisdn);
        }
      } else {
        successInformation = getText(SUCCESS_MSGS.BUY_AIRTIME_FOR_OTHERS_SUCCESS_MSG, response.currency, response.totalAmount, recipientMsisdn);
      }

      if (!isAmMasked)
        dispatch(callCheckAMBalance({ data: { msisdn: loggedInNumber, pin: pin } }))

      if (loggedInNumber === recipientMsisdn) {
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_SUCCESSFUL_SELF });
      }
      else
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_SUCCESSFUL_OTHERS });

      dispatch(callCheckGSMBalance(createCheckGSMBalancePayload({ msisdn: loggedInNumber, fetchLoan: isLoanFeatureEnable() })));
      navigate(SUCCESS_V2, { state: { ...response, operator: locData?.data?.operator, successInformation, extraInformation, ...loanSummaryFields, extraAirtime: locData?.data?.extraAirtime, type } });

      sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_SUCCESSFUL });
      if (isDualCurrency()) {
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: getIsGuestUser() ? `${BUY_AIRTIME_EVENTS.GUEST_PAYMENT_SUCCESSFUL_AM_}${currency}` : `${BUY_AIRTIME_EVENTS.PAYMENT_SUCCESSFUL_AM}_${currency}` });
      } else if (isFromAirtimeLoanScreen) {
        triggerAirtimeFullAndPartialLoanEvents(locData?.data?.amount, AIRTIME_LOAN_EVENTS.PAYMENT_SUCCESSFUL_AM);
      } else
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_SUCCESSFUL_AM });
    },

    errorCallback: function (response: any = {}) {
      if (!invalidAMPinStatuses?.includes(response.statusCode))
        navigate(FAILED_V2, { state: { ...response, type } });

      switch (response?.statusCode) {
        case errorCodes.TRANSACTION_LIMIT_ERROR_CODES:
          response.message = errors.TRANSACTION_LIMIT_ERROR;
          navigate(FAILED_V2, { state: { ...response, type } });
          if (loggedInNumber !== recipientMsisdn)
            sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.TRNX_LIMIT_BREACH });
          break;
        case errorCodes.INCORRECT_PIN_ERROR_CODE:
          if (!isFromAirtimeLoanScreen)
            sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_FAIL_AM_INCORRECT_PIN });
          else
            triggerAirtimeFullAndPartialLoanEvents(locData?.data?.amount, AIRTIME_LOAN_EVENTS.PAYMENT_FAIL_AM_INCORRECTPIN);
          break;
        case errorCodes.INSUFFICIENT_BALANCE_ERROR_CODE:
          if (!isFromAirtimeLoanScreen)
            sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_FAIL_AM_INSUFFICIENT_BALANCE });
          else
            triggerAirtimeFullAndPartialLoanEvents(locData?.data?.amount, AIRTIME_LOAN_EVENTS.PAYMENT_FAIL_AM_INSUFFICIENTBAL);
          break;
        default:
          if (!isFromAirtimeLoanScreen)
            sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_FAIL_AM_OTHERS });
          else
            triggerAirtimeFullAndPartialLoanEvents(locData?.data?.amount, AIRTIME_LOAN_EVENTS.PAYMENT_FAIL_AM_OTHERS);
      }

      // if (response?.message)
      //   setPinError?.(response.message);

      sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_FAIL });
      if (isDualCurrency()) {
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: getIsGuestUser() ? `${BUY_AIRTIME_EVENTS.GUEST_PAYMENT_FAILED_AM_}${currency}` : `${BUY_AIRTIME_EVENTS.PAYMENT_FAILED_AM}_${currency}` });
      } else if (isFromAirtimeLoanScreen) {
        triggerAirtimeFullAndPartialLoanEvents(locData?.data?.amount, AIRTIME_LOAN_EVENTS.PAYMENT_FAILED_AM);
      } else
        sendGA4Event({ category: BUY_AIRTIME_EVENTS.BUY_AIRTIME, action: BUY_AIRTIME_EVENTS.PAYMENT_FAILED_AM });
    }
  }

  store.dispatch(callProcessTxnV2(payload));
};

export function buyBundleV2(pin: string, locData: IPaymentOptionsLocData, navigate: NavigateFunction, isAmMasked?: boolean) {
  const loggedInNumber = getPhoneNumberFromLs() || "";
  const recipientMsisdn = parseMsisdn(locData.data.msisdn);

  const payload: any = {
    data: {
      "provider": RECHARGE_SERVICE,
      "paymentMode": locData.data.paymentMode,
      "transactionType": PREPAID_BUY_BUNDLES,
      "requestingMsisdn": loggedInNumber,
      "recipientMsisdn": recipientMsisdn,
      "productCode": locData.data.productCode,
      "amount": locData.data.amount,
      "currency": locData?.data?.currency,
      "units": locData?.data?.otherAmount,
      tkn: locData?.data?.tkn
    },

    successCallback: (response: any) => {
      response.totalAmount = locData?.data?.amount;
      response.currency = locData?.data?.currency;
      response.units = locData?.data?.otherAmount;
      const successInformation = getText(SUCCESS_MSGS.BUY_BUNDLE_SUCCESS_MSG, response.currency, response.totalAmount);
      if (!isAmMasked && locData?.data?.paymentMode == PAY_OPTION_AIRTEL_MONEY) {
        store.dispatch(callCheckAMBalance({ data: { msisdn: loggedInNumber, pin: pin } }))
      }
      store.dispatch(callCheckGSMBalance(createCheckGSMBalancePayload({ msisdn: loggedInNumber, fetchLoan: isLoanFeatureEnable() })));
      navigate(SUCCESS_V2, { state: { ...response, operator: locData.data.operator, successInformation, extraAirtime: locData?.data?.extraAirtime, type: PAYMENT_METHODS_ROUTE } });

      sendBuyBundleSuccessEvents(locData, loggedInNumber, recipientMsisdn);
    },

    errorCallback: function (response: any = {}) {
      navigate(FAILED_V2, { state: { ...response, type: PAYMENT_METHODS_ROUTE } });
      sendBuyBundleEvent(FAILED);
      if (locData?.data?.paymentMode == PAY_OPTION_AIRTEL_MONEY) {
        switch (response?.statusCode) {
          case errorCodes.INCORRECT_PIN_ERROR_CODE:
            sendGA4Event({ category: "buy-bundle", action: `buy_bndl_paymentfailed_am_wrongpin` });
            break;
          case errorCodes.BUY_BUNDLE_INSUFFICIENT_BALANCE_ERROR_CODE:
            sendGA4Event({ category: "buy-bundle", action: `buy_bndl_paymentfailed_am_lowbal` });
            break;
          default:
            sendGA4Event({ category: "buy-bundle", action: `buy_bndl_paymentfailed_am_others` });
        }
      }

      sendBuyBundleFailureEvents(locData);
    }
  };
  if (pin) {
    payload.data["pin"] = pin;
  }
  store.dispatch(callProcessTxnV2(payload));
}

export function getTransactionLimitText(data?: any, isRecharge: boolean = false) {
  const downloadLink = store.getState()?.config?.launchConfig?.downloadLink;
  const errorMsg = getText(headings.TRANSACTION_LIM_BREACHED, data?.currency, data?.transactionMaxLimit, downloadLink);
  return isRecharge ? errorMsg : `${getText(headings.TRANSACTION_LIMIT_BREACHED_HEADING)}, ${errorMsg}`
};
