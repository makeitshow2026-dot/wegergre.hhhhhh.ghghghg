import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RootState } from "../../../Redux";
import useText from "../../../hooks/useText";
import { useTimer } from "../../../hooks/useTimer";
import { AIRTEL_MONEY, errorCodes, SOME_ERR } from "../../../data/constants";
import { callResendOtpV2, callSendOtp, callVerifyOtp } from "../../../Redux/slices/loginSlice";
import { VERIFY_OTP_ERROR_CODES } from "../../../data/smartcash";
import { useOtpAutoRead } from "../../../hooks/useAutoReadOTP";

interface IViewOTPData {
  sendOtpPayload: any;
  version: string;
  OTPLength: number;
  verifySuccesCallBack?: (resp: any) => void;
  verifyErrorCallback?: (resp: any) => void;
  resendOTPSuccessCallback?: (resp: any) => void;
  resendOTPFailureCallback?: (resp: any) => void;
}

export const useViewOtpData = ({ sendOtpPayload, version, OTPLength, verifySuccesCallBack, verifyErrorCallback, resendOTPSuccessCallback, resendOTPFailureCallback }: IViewOTPData) => {

  const defaultTimer = Number(useSelector((state: RootState) => state?.config?.launchConfig?.otpTimer)),
    isAutoOTPEnabled = useSelector((state: RootState) => state?.config?.launchConfig?.isAutoOTPEnabled);
  const [autoOTP, resetAutoOtp] = useOtpAutoRead(isAutoOTPEnabled);
  const [otp, setOtp] = useState<string>("");
  const [OTPId, setOTPId] = useState<string>("");
  const [isReset, setReset] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [canResendOtp, setCanResendOtp] = useState<boolean>(false);
  const [hideResend, setHideResend] = useState<boolean>(false);

  const { hideLoader = true, mobileNumber, otpTemplateId, paymentMode = AIRTEL_MONEY, transactionType = otpTemplateId, ...rest } = sendOtpPayload;

  const dispatch = useDispatch();

  const handleStopTimer = () => {
    setCanResendOtp(true)
  };

  const { timer, startTimer } = useTimer(defaultTimer, handleStopTimer);
  const { getText } = useText();


  useEffect(() => {
    sendOtp()
  }, [])

  useEffect(() => {
    if (autoOTP?.length === OTPLength) {
      verifyOtp(autoOTP);
    }
  }, [autoOTP]);

  const sendOtp = () => {

    setIsSending(true)
    const payload = {
      data: {
        isEmail: false,
        isSMS: true,
        isWhatsapp: false,
        mobileNumber: mobileNumber,
        otpTemplateId: otpTemplateId,
        ...rest
      },
      hideLoader: hideLoader,
      callback: (response: any) => {
        if (response.statusCode === 200) {
          handleErrorMsg("");
          setOTPId(response?.result?.otpReferenceTransactionId || "");
          startTimer();
          setHideResend(false);
        } else if (response?.message) {
          handleErrorMsg(response.message || getText(SOME_ERR));
          setHideResend(true);
        }
        setIsSending(false)
      },
      version,
      errorCallback: (response: any) => {
        handleErrorMsg(response?.message || getText(SOME_ERR));
      },

    }
    dispatch(callSendOtp(payload))
  }

  const handleErrorMsg = (errorMsg: string) => {
    setErrorMsg(errorMsg)
  }

  const handleOtp = (value: any) => {
    setOtp(value);
    if (OTPId && errorMsg)
      handleErrorMsg("");
    if (OTPId && value.length === OTPLength)
      verifyOtp(value);
    if (isReset)
      setReset(false);
  }

  const resendOTPCallback = (response: any) => {
    resetAutoOtp();
    setIsSending(false)
    if (response?.statusCode === 200) {
      setOTPId(response?.result?.otpReferenceTransactionId || "");
      setCanResendOtp(false);
      startTimer();
      handleErrorMsg("");
      setReset(false);
      resendOTPSuccessCallback?.(response)
    } else {
      setReset(false);
      handleErrorMsg(response?.message);
      if (response.statusCode === 5041)
        setHideResend(true);
      resendOTPFailureCallback?.(response)
    }
  }

  const resendOtp = useCallback(() => {
    setReset(true);
    setIsSending(true)
    handleErrorMsg("");
    handleOtp("");
    const payload = {
      data: {
        otpReferenceTransactionId: OTPId,
      },
      version,
      hideLoader: true,
      callback: (resp: any) => resendOTPCallback(resp)
    };
    OTPId && dispatch(callResendOtpV2(payload));
  }, [OTPId])

  const successCallback = (response: any) => {
    setOTPId("")
    verifySuccesCallBack?.(response)
  }

  const errorCallback = (response: any) => {
    const message = `${response?.message}`;
    if (response?.statusCode === errorCodes.OTP_LIMIT_EXHAUSTED_ERROR_CODE || response?.statusCode === VERIFY_OTP_ERROR_CODES.LIMIT_EXHAUSTED) {
      startTimer();
      setHideResend(true);
    }
    handleErrorMsg(message);
    verifyErrorCallback?.(response);
    setReset(true);
  }

  const verifyOtp = (otpValue?: string) => {
    const payloadData = {
      otp: otpValue ?? otp,
      otpReferenceTransactionId: OTPId,
      transactionType: transactionType,
      paymentMode: paymentMode
    }
    const payload = {
      data: { ...payloadData },
      callback: (response: any) => {
        if (response.statusCode === 200) {
          setOTPId("");
          successCallback(response)
        } else {
          errorCallback(response)
        }
      },
      errorCallback: (response: any) => errorCallback(response),
      version,
      hideLoader: false,
    };
    dispatch(callVerifyOtp(payload));
  }

  const handleOtpSubmit = () => {
    handleErrorMsg("");
    if (OTPId && otp.length === OTPLength) {
      verifyOtp();
    }
  }



  return { otpId: OTPId, timer, handleOtpSubmit, errorMsg, resendOtp, handleOtp, isReset, canResendOtp, isSending, hideResend }
}

