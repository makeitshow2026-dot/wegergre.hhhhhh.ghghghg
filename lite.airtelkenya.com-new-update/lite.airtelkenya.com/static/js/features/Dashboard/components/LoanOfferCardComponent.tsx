import React from "react";
import { headings, NG } from "../../../data/constants";
import { LOAN } from "../../../data/loan";
import { formatAmount, isSmallDevice } from "../../../utils/commonUtils";
import { getText } from "../../../helpers/translateHelper";
import { LoanItemType } from "../../../config/loanInterfaces";
import { checkCurrentOpco } from "../../../helpers/commonHelpers";
import Icon from "../../../components/Icon";

interface IPropsLoanOfferCard {
  data?: LoanItemType;
  isFailed?: boolean;
  handleClick?: (data?: LoanItemType) => void;
  handleRefreshClick?: () => void
}

const LoanOfferCardComponent = ({ data, isFailed, handleClick, handleRefreshClick }: IPropsLoanOfferCard) => {

  const { GET_LOAN_DETAILS_FAILED_TEXT, LOAN_TAKEN_CARD_TEXT, LOAN_ELIGIBILITY_CARD_TEXT, TAKE_LOAN, SHOW_MORE } = LOAN;
  const isSmallDeviceFlag = isSmallDevice();

  const handleCardClick = () => {
    if (isFailed) {
      handleRefreshClick?.()
    } else
      handleClick?.(data)
  }

  return <>

    <div className={`bg-cover h-full flex p-10 gap-10 ${checkCurrentOpco(NG) ? 'bg-[url(assets/icons/Loan_card_bg_purple_icn.svg)]' : 'bg-[url(assets/icons/loan_card_bg_icn.svg)]'} absolute w-[100%]`}>
      {
        isFailed || (!data?.eligible && data?.amountPending) ?
          <div className="flex text-[18px] text-white items-center w-[70%] pr-10 pl-10">
            <span className="text-[18px] flex items-center font-bold">{getText(GET_LOAN_DETAILS_FAILED_TEXT)}</span>
          </div>
          :
          <div className="flex items-center text-white font-bold text-[14px] w-[70%] px-10">
            {getText(data?.amountPending ? LOAN_TAKEN_CARD_TEXT : LOAN_ELIGIBILITY_CARD_TEXT, data?.currency ?? '', formatAmount(data?.usableCreditLimt ?? data?.totalCreditLimit ?? 0, 0,))}
          </div>
      }
      <div className={`w-[30%] flex items-center justify-end ${isSmallDeviceFlag ? "" : "pr-10"} `}>
        <button tabIndex={0} className={`navigation-cta-v2 rounded-[1.5rem] min-w-[96px] border border-white max-h-[50px] l-24 flex items-center justify-center p-5`} onClick={handleCardClick}>
          <div className={`label text-white text-center text-14 font-bold xss:text-14 flex items-center`}>
            {isFailed ?
              <span className="reload-icn"><Icon className="loan-reload-icn mr-4" name={checkCurrentOpco(NG) ? "loan_reload_ng" : "loan_reload"} width={12} height={12} /></span>
              :
              null
            }
            {getText(isFailed ? headings.RELOAD : ((!data?.eligible && data?.amountPending) ? SHOW_MORE : TAKE_LOAN))}
          </div>
        </button>
      </div>
    </div>
  </>
}

export default React.memo(LoanOfferCardComponent)