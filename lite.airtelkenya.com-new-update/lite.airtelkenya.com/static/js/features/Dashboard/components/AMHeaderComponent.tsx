import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

/*Core components imports*/
import { AMBalHeader } from "../../../components/AMBalHeader";
import { MaskedAMBal } from "../../../components/MaskedAMBal";
import { UserLocked } from "../../../components/UserLocked";
import { UserBarred } from "../../../components/UserBarred";

/*Helpers imports */
import { getAMUiType } from "../../../helpers/dashboardHelpers";
import { getText } from "../../../helpers/translateHelper";

/*Common utils imports*/
import { isDualCurrency, checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";
import { sendGAEventsForGuestLogin } from "../../../helpers/dashboardHelpers";

import { VIEW_AM_BALANCE, AM_UI_TYPE, HOME } from "../../../data/constants";

interface IAMHeaderProps {
  showErrPopup: () => void
}

const AMHeaderComponent = ({ showErrPopup }: IAMHeaderProps) => {

  const locData = useLocation().state || {};
  const navigate = useNavigate()

  const handleClick = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate('/')
      sendGAEventsForGuestLogin(VIEW_AM_BALANCE)
    }
  }

  const amBalHeaderUI = () => {
    const uiType = getAMUiType();
    switch (uiType) {
      case AM_UI_TYPE.NO_BARED_USER:
        return <div className="flex relative">
          <div className="am-bal w-full">
            <MaskedAMBal
              mask="XXXXXXXXXX"
              iconClass={`h-48 min-w-[48px] min-h-[48px] w-48 bg-gray-200 rounded-full flex justify-center items-center ${isDualCurrency() ? 'mt-26' : ''}`}
              maskStyle="text-black font-bold pr-10 text-22"
              currencyStyle="text-redBuyButton font-bold pr-10 text-17"
              balanceStyle="text-black font-bold pr-20 text-14"
              from={HOME}
            />
          </div>
        </div>
      case AM_UI_TYPE.GUEST_USER:
        return <div className={`flex justify-between items-center am-bal w-full `}>
          <span className="text-sm font-medium mr-[10%]">{getText("AIRTEL_MONEY_BALANCE")}</span>
          <button onClick={handleClick} className="w-120 bg-whiteSubmitButton text-black border border-solid border-black font-semibold text-center text-18 py-5 mr-[5px] rounded-md">{getText("VIEW")}</button>
        </div>
      case AM_UI_TYPE.AM_LOCKED_USER:
        return <UserLocked locData={locData} />
      default:
        return <UserBarred showErrPopup={showErrPopup} />
    }
  }

  return <>
    <AMBalHeader>
      {amBalHeaderUI()}
    </AMBalHeader>
  </>
}

export default AMHeaderComponent;