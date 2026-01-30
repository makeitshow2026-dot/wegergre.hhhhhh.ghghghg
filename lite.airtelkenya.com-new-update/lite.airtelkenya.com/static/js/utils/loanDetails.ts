import { store } from "../Redux";
import { getSessionStorage } from "./localStorage";
import { getPhoneNumberFromLs, formatAmount, getTotalAmount } from "./commonUtils";
import { getText } from "../helpers/translateHelper";
import { VENDOR_ID_KEY, headings, VOICE, DATA, COMBO, AIRTIME_SMALL_CASE, COMBO_AND_MORE_SMALL_CASE, AIRTIME_CAPS, DATA_SMALL_CASE, VOICE_SMALL_CASE, COMBO_AND_MORE, DATA_CAPS } from "../data/constants";
import { LOAN } from "../data/loan";
import { LoanItemType, LoanTxnType } from "../config/loanInterfaces";
import { checkIsBetaFeatureAvailable } from "../helpers/betaHelper";
import { PAYMENT_METHODS_ROUTE, recharge, REPAY_AIRTIME_LOAN } from "../routes/routeConstants";
import { LOAN_EVENTS } from '../data/eventActions';
import { eventCategory } from '../data/events';
import { sendGA4Event } from '../services/ga4';
import { getTimeStamp } from './date';
import { TZ } from "../data/globals";
import { addSpaceInMsisdn } from "../helpers/commonHelpers";

const AIRTIME_LOAN_EVENTS = LOAN_EVENTS[TZ]

export const getTxnDetails = (data: LoanTxnType) => {
  const { ADVANCE, RECEIVED_FROM, PAID_TO } = headings
  const { LOAN_REPAYMENT } = LOAN
  return {
    label: getText(data?.type === ADVANCE ? RECEIVED_FROM : PAID_TO),
    name: data?.type === ADVANCE ? `${data.subType ? getText(data.subType) : ''} Loan` : getText(LOAN_REPAYMENT),
    payeeCurrency: data?.currency,
    transactionDate: data?.type === ADVANCE ? data?.dateBorrowed : data?.dateRecovered,
    amount: data?.type === ADVANCE ? data?.amountBorrowed : data?.repaymentAmount,
    transactionType: data?.type === ADVANCE ? 'MR' : ''
  }
}


export const getLoanTransactionPayload = (payload: any, callBack: (res: any) => void, errorCallback: () => void) => {
  return ({
    data: {
      msisdn: getPhoneNumberFromLs(),
      historyType: headings.ALL,
      ...payload
    },
    hideLoader: true,
    callback: (response: any) => {
      callBack(response);
    },
    errorCallback: () => {
      errorCallback()
    }
  })
}

export const getLoanDetails = (vendorId?: string) => {
  const vendorID = vendorId ?? getVendorId();
  const loanDetails = store.getState()?.balance?.loanDetails;

  return loanDetails?.filter((item: LoanItemType) => item?.vendorId === vendorID)?.[0] ?? {}
}

export const getCategoryHeaderText = (id: string) => {
  const { SELECT_AIRTIME_LOAN, SELECT_COMBO_LOAN, SELECT_DATA_LOAN, SELECT_VOICE_LOAN } = LOAN;
  let text = ''
  switch (id) {
    case AIRTIME_CAPS:
      text = SELECT_AIRTIME_LOAN;
      break;
    case COMBO_AND_MORE:
      text = SELECT_COMBO_LOAN;
      break;
    case DATA_CAPS:
      text = SELECT_DATA_LOAN;
      break;
    default:
      text = SELECT_VOICE_LOAN
  }

  return getText(text)
}

export const getPacksData = (data: any) => {
  return {
    ...data,
    price: data?.amount,
    packName: data?.productName,
    validity: `${data?.validity} ${data?.validityUnit}`,
    currency: data?.currency,
    benefits: ''
  }
}

export const getLoansProducts = (vendorId?: string) => {
  const vendorID = vendorId ?? getSessionStorage(VENDOR_ID_KEY) ?? '';
  const loanProducts = store.getState().loanStore.loanProducts?.[vendorID]?.products ?? {}

  return loanProducts
}

export const getSuccessStateData = (response: any, successMsg?: string) => {
  const { msisdn, serviceFee, creditAmount, totalDebtsAmount, transactionId, currency } = response
  return {
    phoneNumber: msisdn,
    serviceFee,
    airtimeLoan: creditAmount,
    repaymentAmount: totalDebtsAmount,
    currency,
    txnId: transactionId || undefined,
    transactionDateAndTime: getTimeStamp(),
    successInformation: successMsg ?? "",
    extraInformation: {
      message: getText(LOAN?.APPLY_LOAN_PAYMENT_METHOD_EXTRA_INFO, currency, formatAmount(totalDebtsAmount, 0)),
      infoIcn: true
    },
    type: PAYMENT_METHODS_ROUTE
  }
}

export const getTxnDetailsData = (txnData: any, id: string) => {
  const { amount, currency, serviceFee, packName = undefined, price = undefined } = txnData;
  const repaymentAmount = getTotalAmount(amount, serviceFee)
  return ({
    PHONE_NUMBER: addSpaceInMsisdn(getPhoneNumberFromLs()),
    BUNDLE_NAME: id !== AIRTIME_CAPS && packName ? `<span>${packName}</span>` : undefined,
    [id === AIRTIME_CAPS ? "AIRTIME_LOAN" : "BUNDLE_LOAN"]: `<span class="font-medium text-18"> <span class="text-[#EC1B24] font-bold text-14"> ${currency}</span> ${formatAmount(id === AIRTIME_CAPS ? amount : price)}</span>`,
    SERVICE_FEE: `<span class="font-medium text-18"><span class="text-[#EC1B24] font-bold text-14">${currency}</span> ${formatAmount(serviceFee)}</span>`,
    REPAYMENT_AMOUNT: `<span class="font-medium text-18"><span class="text-[#EC1B24] font-bold text-14">${currency}</span> ${repaymentAmount}</span>`,
    LOAN_REPAYMENT_INFO :getText(LOAN?.APPLY_LOAN_TXN_DETAILS_EXTRA_INFO, currency, repaymentAmount),
  });
}

export const getSelectLoanHeaderText = (id: string) => {
  let text = '';
  switch (id) {
    case AIRTIME_SMALL_CASE:
      text = getText(AIRTIME_CAPS);
      break;
    case VOICE_SMALL_CASE:
      text = getText(VOICE);
      break;
    case DATA_SMALL_CASE:
      text = getText(DATA);
      break;
    case COMBO_AND_MORE_SMALL_CASE:
      text = getText(COMBO);
      break;
  }
  return `${text} Loan`
}

export const isLoanFeatureEnable = () => {
  const { isEnabled = false, betaCode = "" } = store.getState().config?.launchConfig?.loanConfig ?? {}
  return (isEnabled && checkIsBetaFeatureAvailable(betaCode))
}

export const getLoanRepaySuccessMsg = (source: string, response: any, locData: any) => {
  const { currency } = response;
  const { amount, amountPending } = locData?.data;
  let successInformation, extraInformation, loanSummaryFields: any = {};

  if (source === recharge.RECHARGE) {
    extraInformation = { infoIcn: true, message: "" }
    loanSummaryFields = {
      airtimeRecharge: +amount > amountPending ? formatAmount(+amount - amountPending, 0) : "0",
      airtimeLoanRepayment: +amount < amountPending ? formatAmount(amount, 0) : formatAmount(amountPending, 0)
    }
    successInformation = getText(LOAN.BUY_AIRTIME_LOAN_AM_SUCCESS, currency, loanSummaryFields?.airtimeRecharge)
    extraInformation.message = getText(LOAN?.AM_PAYMENT_METHOD_EXTRA_INFO, currency, loanSummaryFields?.airtimeLoanRepayment)
  } else if (source === REPAY_AIRTIME_LOAN) successInformation = getText(LOAN.REPAY_LOAN_SUCCESS)

  return { successInformation, extraInformation, loanSummaryFields }
}

export const getDefaultVendor = () => {
  const loanDetails = store.getState().balance.loanDetails;
  const vendorDetail = loanDetails?.[0]?.eligible ? loanDetails?.[0] : {}
  return vendorDetail;
}

export const getRepayLoanDetails = () => {
  const loanDetails = store.getState().balance?.loanDetails ?? [];
  const vendorDetail = loanDetails.find((vendor: any) => vendor?.amountPending > 0)
  return vendorDetail ?? {};
}

export const getLoanType = (amount: string | number) => {
  const loanDetails = getLoanDetails();
  const { amountPending = 0 } = loanDetails;
  return amount >= amountPending ? AIRTIME_LOAN_EVENTS.FULL_PAYMENT : AIRTIME_LOAN_EVENTS.PARTIAL_PAYMENT;
}

export const triggerAirtimeFullAndPartialLoanEvents = (amount: string | number, action: string) => {
  const type = getLoanType(amount);
  sendGA4Event({ category: eventCategory.AIRTIME_LOAN, action: `${AIRTIME_LOAN_EVENTS.AIRTIME_LOAN}_${type}_${action}` });
}

export const getVendorId = () => {
  return getSessionStorage(VENDOR_ID_KEY) ?? getDefaultVendor()?.vendorId
}