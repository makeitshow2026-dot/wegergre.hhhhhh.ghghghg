import React, { useMemo } from "react"

import Icon from "../../Icon"
import { GUEST_OTP_VERFICATION_SUBHEADING } from "../../../data/constants"
import useText from "../../../hooks/useText"
import { SEND_OTP } from "../../../features/SecureSms/constants"
import { isDarkModeEnabled, isSmallDevice } from "../../../utils/commonUtils"

interface OTPHeaderProps {
  handleClose?: () => void,
  headerText?: string,
  subHeaderText?: string
}

const OTPHeaderSection = ({ handleClose, headerText, subHeaderText }: OTPHeaderProps) => {
  const { getText } = useText();

  const handleCloseIcnClick = () => {
    handleClose?.()
  }

  const getCloseIcon = useMemo(() => {
    return isDarkModeEnabled() ? 'ic_close_white' : 'ic_close'
  }, []);

  return <div className="text-textColorPrimary">
    <div className="absolute right-[30px] mt-[5px] cursor-pointer" onClick={handleCloseIcnClick}>
      <Icon name={getCloseIcon} width={24} height={24} />
    </div>
    <div className="otp-heading mt-10 font-bold text-16">
      {getText(headerText ?? SEND_OTP)}
    </div>
    {subHeaderText !== '' ? <div className={`pls-enter-otp mt-10 mb-24 font-normal text-12 max-w-[225px] ${isSmallDevice() ? "mb-12" : "mb-24"}`}>
      {getText(subHeaderText ?? GUEST_OTP_VERFICATION_SUBHEADING)}
    </div> : null}
  </div>

}

export default React.memo(OTPHeaderSection)