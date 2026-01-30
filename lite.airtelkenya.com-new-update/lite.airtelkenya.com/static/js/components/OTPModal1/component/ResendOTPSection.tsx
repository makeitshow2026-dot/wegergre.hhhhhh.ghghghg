import React from "react";
import { RESEND_OTP_CTA } from "../../../data/constants"
import useText from "../../../hooks/useText"
import CardLoader from "../../CardLoader";
import { isSmallDevice } from "../../../utils/commonUtils";

interface ResendOTPProps {
  timer: number;
  showResendOtp?: boolean;
  resendOtp: () => void;
  canResendOtp?: boolean;
  isSending: boolean;
}
const ResendOTPSection = ({ timer, showResendOtp = true, resendOtp, canResendOtp = true, isSending }: ResendOTPProps) => {
  const { getText } = useText();
  const handleResendClick = () => {
    resendOtp()
  }

  return <>
    {showResendOtp && <div className={`resend-otp-ctn text-[#EC1B24] text-12 font-medium flex justify-between items-center ${isSmallDevice() ? "mt-12" : "mt-34"}`}>
      <button tabIndex={0} className={`resend-otp-cta font-bold ${isSending || !canResendOtp ? "opacity-50 pointer-events-none" : ""}`} onClick={handleResendClick}>
        {getText(RESEND_OTP_CTA)}
      </button>
      <div className="resend-timer">
        {isSending ? <CardLoader dotCount={2} height={5} width={5} containerStyle="mt-[10px] mb-[5px]" /> : !canResendOtp ? `00:${timer < 10 ? `0${timer}` : timer}` : null}
      </div>
    </div>
    }
  </>
}

export default React.memo(ResendOTPSection)