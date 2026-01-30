import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { getIsGuestUser, getPhoneNumberFromLs, isSmallDevice } from "../../utils/commonUtils";
import { addSpaceInMsisdn } from "../../helpers/commonHelpers";
import { GUEST } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";

/**
 * User shown on dashboard
 */
export const User = () => {
  const phoneNumber = getPhoneNumberFromLs();
  const isGuestUser = getIsGuestUser();
  let user = useSelector((state: RootState) => state?.home?.userInfo?.customerName)
  if (isGuestUser) {
    user = getText(GUEST)
  }
  return <div className={`pr-5 text-textColorPrimary select-none max-w-[132px] xss:max-w-[110px] pointer-events-none ${isSmallDevice() ? "max-w-[94px]" : ""}`}>
    <p className="user-name text-15 truncate">   {user || ""}</p>
    <h4 className={`phone-num font-bold ${isSmallDevice() ? "text-14" : "text-16"}`}>{!isGuestUser && addSpaceInMsisdn(phoneNumber) || ""}</h4>
  </div>
}
