import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import useText from "./useText";
import { RootState } from "../Redux";
import { checkIsBetaFeatureAvailable } from "../helpers/betaHelper";
import { OTP_TEXT, OTP_TRANS_LIMIT_BETA_NAME } from "../data/otpConst";
import { callTransactionLimitConfigApi } from "../Redux/slices/configSlice";
import { formatAmount } from "../utils/commonUtils";
import { headings } from "../data/constants";

const useCheckTransactionLimit = (transactionType: string = '', isOtpLimitCheckEnable: boolean = true,betaFeatureName=OTP_TRANS_LIMIT_BETA_NAME) => {

  const { isFetched, limitConfig } = useSelector((state: RootState) => state?.config?.transactionLimitConfig);
  const [otpWarningMsg, setOtpWarningMsg] = useState<string>('')
  const [maxMinLimit, setMaxMinLimit] = useState<string>('');
  const { getText } = useText();
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isFetched) {
      dispatch(callTransactionLimitConfigApi({}))
    }
  }, [isFetched,dispatch])

  const isBetaEnable = useMemo(() => {
    return checkIsBetaFeatureAvailable(betaFeatureName);
  }, [betaFeatureName])

  const getConfigData = useMemo(() => {
    return limitConfig?.[transactionType] ?? {};
  }, [transactionType, limitConfig])

  const checkTransLimit = (amount: string | number, currency: string, errorMessage: string = OTP_TEXT.OTP_LIMIT_VALIDATION_TEXT) => {
    const { isEnabled = false, isOtpEnabled = false, otpLimit = {}, maxLimit = {}, minLimit = {} } = getConfigData;
    if (isEnabled) {
      const minLimitMessage = +amount < (minLimit?.[currency]) ?
        getText(headings.AMOUNT_SHOULD_BE_GREATER_EQ, `${currency} ${formatAmount(minLimit?.[currency])}`)
        :
        +amount > (maxLimit?.[currency]) ?
          getText(headings.AMOUNT_CANT_EXCEED, `${currency} ${formatAmount(maxLimit?.[currency])}`)
          : '';

      if (minLimitMessage !== '') {
        setMaxMinLimit(minLimitMessage);
        otpWarningMsg && setOtpWarningMsg('')
        return;
      }  
      if (isOtpLimitCheckEnable) {
        const message = (isOtpEnabled && isBetaEnable && +amount >= (otpLimit?.[currency])) ? getText(errorMessage) : '';
        setOtpWarningMsg(message);
      }
      maxMinLimit && setMaxMinLimit('');
    }
  }

  return { otpWarningMsg, checkTransLimit, amountErrorMsg: maxMinLimit }

}

export default useCheckTransactionLimit