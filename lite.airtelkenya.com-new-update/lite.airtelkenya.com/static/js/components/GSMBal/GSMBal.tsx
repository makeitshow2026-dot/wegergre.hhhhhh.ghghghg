import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { BAL_TYPE_AIRTIME, BAL_TYPE_DATA, BAL_TYPE_VOICE, headings, BALANCE_TYPE_GUEST_VAL } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import { formatAmount, getIsGuestUser, checkAndUpdateOfflinePopupFlag } from "../../utils/commonUtils";
import CardLoader from "../CardLoader";
import { sendGAEventsForGuestLogin } from "../../helpers/dashboardHelpers";
import { useNavigate } from "react-router-dom";

/**
 * Component for gsm balance.
 * Used in V2
 */
export const GSMBal = ({ balType, textStyle, valueStyle, unitStyle, gsmBalStyle, decimalLimit }: GSMBalProp) => {
  let value = "", unit = "";
  let minimumFractionDigits, maximumFractionDigits;
  const balance = useSelector((state: RootState) => state?.balance?.balance),
    currency = useSelector((state: RootState) => state?.config?.basicConfig?.currency?.[0]) || "";
  const isGuestUser = getIsGuestUser();
  let guestAmount = "";

  const navigate = useNavigate();

  if (balType === BAL_TYPE_AIRTIME) {
    value = balance?.airtimeBal?.total || "";
    unit = isGuestUser ? currency : balance?.airtimeBal?.currency ?? '';
    guestAmount = BALANCE_TYPE_GUEST_VAL.AIRTIME;
  }
  else if (balType === BAL_TYPE_VOICE) {
    value = balance?.voiceBal?.total || "";
    unit = getText(headings.MINS);
    guestAmount = BALANCE_TYPE_GUEST_VAL.VOICE;
  }
  else if (balType === BAL_TYPE_DATA) {
    value = balance?.dataBal?.value || "";
    unit = balance?.dataBal?.unit || headings.MB;
    guestAmount = BALANCE_TYPE_GUEST_VAL.DATA;
  }

  if (decimalLimit?.isEnabled) {
    if (Number(value) <= decimalLimit?.digitLen) {
      minimumFractionDigits = 1;
      maximumFractionDigits = 1;
    } else {
      minimumFractionDigits = 0;
      maximumFractionDigits = 0;
    }
  }

  function getAmount(value: string, minimumFractionDigits: any, maximumFractionDigits: any) {
    if (balType === BAL_TYPE_DATA)
      return value;
    return formatAmount(+value, minimumFractionDigits, maximumFractionDigits);
  }

  const handleClick = () => {
    if (!isGuestUser)
      return;
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate('/');
      sendGAEventsForGuestLogin(balType)
    }
  }

  return <div className={`gsm-balance ${gsmBalStyle}`}>
    <div className={`text ${textStyle}`}>{getText(balType)}</div>
    <div tabIndex={-1} className={`value ${valueStyle}`} onClick={handleClick}>{!isGuestUser ? (balance?.isFetchingGSMBalance ? <CardLoader dotCount={2} height={7} width={7} containerStyle="mt-[10px] mb-[5px] mt-[30px]" /> : ((value || value == '0') ? getAmount(value, minimumFractionDigits, maximumFractionDigits) : "----")) : guestAmount}</div>
    {(isGuestUser || !balance?.isFetchingGSMBalance) && <div className={`unit ${unitStyle}`}>{unit || ""}</div>}
  </div>
}

export interface GSMBalProp {
  //label code
  balType: string;
  textStyle?: string;
  valueStyle?: string;
  unitStyle?: string;
  gsmBalStyle?: string;
  decimalLimit?: any;
}