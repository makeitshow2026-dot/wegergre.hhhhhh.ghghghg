import { useCallback } from "react";

import { useLockedBody } from 'usehooks-ts';
import Modal from "../Modal/Modal"
import { OTP_LENGTH, V4 } from "../../data/constants";

import OTPHeaderSection from "./component/OTPHeaderSection";
import OTPInput from "../OtpInput";
import ResendOTPSection from "./component/ResendOTPSection";
import { useViewOtpData } from "./hooks/useOtpData";
import { isSmallDevice } from "../../utils/commonUtils";

interface IOTPModal {
  handleClose: (arg: boolean) => void;
  version?: string;
  transactionType?: string;
  sendOtpPayload?: any;
  OTPLength?: number;
  heading?: string;
  successCallback: (response: any) => void;
  errorCallback?: (response: any) => void;
  resendOTPSuccessCallback?: (response: any) => void;
  resendOTPFailureCallback?: (response: any) => void;
}

const OTPModal = ({ handleClose, version = V4, sendOtpPayload, OTPLength = OTP_LENGTH, heading, successCallback, errorCallback, resendOTPSuccessCallback, resendOTPFailureCallback }: IOTPModal) => {

  const { timer, resendOtp, errorMsg, handleOtp, handleOtpSubmit, isReset, canResendOtp, isSending, hideResend } = useViewOtpData(
    {
      sendOtpPayload,
      version,
      OTPLength,
      verifySuccesCallBack: successCallback,
      verifyErrorCallback: errorCallback,
      resendOTPSuccessCallback,
      resendOTPFailureCallback
    }
  );

  useLockedBody();

  const handleOnClose = useCallback(() => {
    handleClose(false)
  }, [])

  return (
    <Modal isOpen={true}>
      <div className={`otp-modal-ctn fixed top-[52px] w-[90%] m-auto   rounded-[8px] bg-secondaryBackgroundColor flex flex-col items-center p-24 left-0 right-0 ${isSmallDevice() ? "m-h-[200px]" : "m-h-[300px]"}`}>
        <div className="-mt-10 max-w-[90%]">
          <div className="otp-ctn">
            <OTPHeaderSection headerText={heading} handleClose={handleOnClose} />
            <OTPInput autoFocus isNumberInput length={OTPLength} className="otpContainer flex"
              inputClassName={`outline-0 otpInput flex-1 ${isSmallDevice() ? "h-[55px] max-w-[45px]" : "h-[77px]  max-w-[60px]"} bg-[#fff] border-[#E6E6E6] border rounded-md text-center ml-8 first:ml-0 text-black ${errorMsg ? "border-[1px] border-[#EC1B24] border-[#EC1B24]" : ""}`}
              onChangeOTP={handleOtp} handleSubmit={handleOtpSubmit}
              isReset={isReset} disabled={isSending}
            />
            {!!errorMsg ?
              <div className="otp-error-ctn text-12 font-medium text-[#EC1B24] mt-8 ">
                <div className="text-left">  {errorMsg} </div>
              </div> : null
            }
            <ResendOTPSection timer={timer} resendOtp={resendOtp} canResendOtp={canResendOtp} isSending={isSending} showResendOtp={!hideResend} />
          </div>
        </div>

      </div >
    </Modal>
  )
}

export default OTPModal;
