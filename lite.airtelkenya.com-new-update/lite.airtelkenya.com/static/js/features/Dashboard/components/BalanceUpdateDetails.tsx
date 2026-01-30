import React from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../../Redux";

import { fetchBalance } from "../../BalanceV2/helpers/balanceUtils";
import { getText } from "../../../helpers/translateHelper";
import icons from "../../../config/icons";

import { DATE_FORMAT, UNABLE_BALANCE } from "../../../data/constants";
import { getIsGuestUser, checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";
import { getParsedDate } from "../../../helpers/commonHelpers"
import Icon from "../../../components/Icon";

const BalanceUpdateDetails = () => {
  const refreshGsmBal = useSelector((state: RootState) => state.balance.balance.refreshGsmBal);
  const timestamp = useSelector((state: RootState) => state.balance.balance.timestamp)

  function getfetchBalance() {
    if (checkAndUpdateOfflinePopupFlag())
      fetchBalance();
  }

  return (<>
    {!getIsGuestUser() && (refreshGsmBal ? (
      <div
        onClick={getfetchBalance}
        className={`bg-secondaryBackgroundColor shadow-[0_4px_16px_#455B6324] w-full px-10 py-[4px] mt-[20px] flex justify-between cursor-pointer rounded-[3px] text-14 border border-[#A8A8A841] items-center text-[#EC1B24] `}
      >
        {getText(UNABLE_BALANCE)}
        <Icon name={icons.refreshIcon} />
      </div>
    ) : (
      <div id="balance-last-update-stamp"
        onClick={getfetchBalance}
        className={`bg-secondaryBackgroundColor shadow-[0_4px_16px_#455B6324] w-full px-10 py-[4px] mt-[20px] flex justify-between cursor-pointer rounded-[3px] text-14 border border-[#A8A8A841] items-center text-midnightExpress`}
      >
        {getText("LAST_UPDATED")}
        {getParsedDate(timestamp)}
        <Icon name={icons.refreshIcon} />
      </div>
    ))}
  </>)
}
export default BalanceUpdateDetails;