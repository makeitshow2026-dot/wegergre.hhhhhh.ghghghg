import icons from "../../../config/icons";
import { AIRTEL_MONEY, AM, DATE_FORMAT, YOUR_AM_BAL } from "../../../data/constants";
import { getText } from "../../../helpers/translateHelper";
import { QSG_TEXT } from "../constants";
import Icon from "../../../components/Icon";
import dayjs from "dayjs";

const AMQsg = () => {
  return (
    <div className="AMQsg text-white">
      <div className="heading text-[25px] font-bold text-center mt-[75%]">
        {getText(AIRTEL_MONEY)}
      </div>
      <div className="sub-heading text-18 text-center px-30 mt-14">
        {getText(QSG_TEXT.AM_QSG_DESC)}
      </div>
      <div className="am-qsg-ui-ctn bg-white text-black flex p-16 mx-16 mt-30 rounded-lg">
        <div className="icn-ctn h-48 min-w-[48px] min-h-[48px] w-48 bg-gray-200 rounded-full flex justify-center items-center">
          <Icon name={icons.amWallet} className="am-wallet-icon" />
        </div>
        <div className="amount-ctn flex flex-col ml-16">
          <div className="x-eye-ctn flex font-bold text-18">
            XXXXXXX
            <Icon className="w-[18px] h-[12px] min-w-[22px] min-h-[22px] ml-10" name={icons.showBal} />
          </div>
          <div className="heading text-14 font-medium">
            {getText(YOUR_AM_BAL)}
          </div>
          <div className="last-updated-text text-12 font-light">
            {getText(QSG_TEXT.LAST_UPDATED, dayjs("2025-01-06T12:06:46+05:30").format(DATE_FORMAT))}
          </div>
        </div>
      </div>
    </div>
  )
}
export default AMQsg;