import React from "react";
import { useSelector } from "react-redux";

import { LOAN } from "../../../data/loan";
import { RootState } from "../../../Redux";
import Icon from "../../../components/Icon";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import { getText } from "../../../helpers/translateHelper";
import { getLoanDetails, isLoanFeatureEnable } from "../../../utils/loanDetails";
import { SELECT_LOAN } from "../../../routes/routeConstants";
import { AIRTIME_CAPS, DATA_CAPS, NG } from "../../../data/constants";
import { sendLoanEvent } from "../../../helpers/loanHelper";
import { LOAN_EVENTS_CONST } from "../../../data/eventActions";
import { checkCurrentOpco } from "../../../helpers/commonHelpers";

const LoanInfoCard = ({ type }: { type: string }) => {

  const { showAirtimeLoanCard = false, showBundleLoanCard = false } = useSelector((state: RootState) => state.config.launchConfig?.loanConfig?.loanCardConfig ?? {})
  const navigate = useNavigate();

  const loanFeatureFlag = isLoanFeatureEnable()
  const { LOAN_CARD_TEXT_FOR, TAKE_LOAN } = LOAN;
  const { eligibilities = undefined, totalCreditLimit = 0 } = getLoanDetails();
  const { LOAN_BUY_AIRTIME_PAYMENT_MODE_LOAN_SELECTED, LOAN_BUY_BUNDLE_PAYMENT_MODE_LOAN_SELECTED } = LOAN_EVENTS_CONST;
  const isCurrentOpcoNG = checkCurrentOpco(NG);

  const handleButtonClick = () => {
    sendLoanEvent(type === DATA_CAPS ? LOAN_BUY_BUNDLE_PAYMENT_MODE_LOAN_SELECTED : LOAN_BUY_AIRTIME_PAYMENT_MODE_LOAN_SELECTED
    )
    navigate(`${SELECT_LOAN}/${type.toLowerCase()}/?isFetchProduct=true`)
  }

  return <>
    {((type === DATA_CAPS && showBundleLoanCard) || (type === AIRTIME_CAPS && showAirtimeLoanCard)) && (eligibilities?.[type]?.eligibleAmount > 0 || +totalCreditLimit > 0) && loanFeatureFlag ?
      <div className={`${isCurrentOpcoNG ? "bg-[#915FA0]" : "bg-redBuyButton"} text-[11px] flex justify-between text-white p-8 items-center gap-[3px] rounded-md px-10`}>
        <div className="flex flex-row items-center justify-center gap-[3px]">
          <div className="min-w-[24px]">
            <Icon width={24} height={20} name="loan_info_icon" />
          </div>
          <div className="pr-10" dangerouslySetInnerHTML={{ __html: getText(`${LOAN_CARD_TEXT_FOR}${type}`, eligibilities?.[type]?.currency, eligibilities?.[type]?.eligibleAmount) }}>
          </div>
        </div>
        <div className="min-w-[75px]">
          <Button text={getText(TAKE_LOAN)} handleClick={handleButtonClick}
            customStyle={`w-full bg-white rounded-[2rem] ${isCurrentOpcoNG ? "text-[#915FA0]" : "text-redBuyButton"} text-center text-10 py-[5px] px-[10px] font-black`} />
        </div>
      </div> : null
    }
  </>
}

export default React.memo(LoanInfoCard)
