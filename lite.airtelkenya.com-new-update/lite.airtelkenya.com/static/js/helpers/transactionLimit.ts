import { store } from "../Redux";
import { callCheckTransactionLimit } from "../Redux/slices/globalSlice";
import { getPhoneNumberFromLs } from "../utils/commonUtils";
import { parseMsisdn } from "../utils/commonUtils";
/*
  payload data should be in array and order of array should be - recipientMsisdn,amount,transactionType,paymentMode 
*/
export const checkTransactionLimit = (successCallback: () => void, errorCallback: (data: any) => void, payloadData: (number | string | undefined)[]) => {
  const [recipientMsisdn, amount, transactionType, currency, paymentMode, ampushMsisdn] = payloadData;
  const requestingMsisdn = ampushMsisdn ?? getPhoneNumberFromLs();
  let payload = {
    data: {
      requestingMsisdn,
      recipientMsisdn: parseMsisdn(`${recipientMsisdn}`),
      amount: amount?.toString(),
      transactionType,
      paymentMode,
      currency
    },
    callback: function () {
      successCallback();
    },
    errorCallback: function (data: any) {
      errorCallback(data);
    }
  }

  store.dispatch(callCheckTransactionLimit(payload));
}