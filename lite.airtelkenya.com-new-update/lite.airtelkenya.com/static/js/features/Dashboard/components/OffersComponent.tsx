import { useSelector } from "react-redux";
import { RootState } from "../../../Redux";
import Carousel from "../../../components/Carousel/Carousel";
import LoanOfferCardComponent from "./LoanOfferCardComponent";
import { VENDOR_ID_KEY } from "../../../data/constants";
import { fetchBalance } from "../../BalanceV2/helpers/balanceUtils";
import { setSessionStorage } from "../../../utils/localStorage";
import { LoanItemType, IPropsOffersComponent } from "../../../config/loanInterfaces";
import { checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";
import { sendLoanEvent } from "../../../helpers/loanHelper";
import { LOAN_EVENTS_CONST } from "../../../data/eventActions";

const OffersComponent = ({ handleClick }: IPropsOffersComponent) => {
  const balanceConfig = useSelector((state: RootState) => state.balance);
  const { loanDetails, isLoanFailed } = balanceConfig;

  const handleCardClick = (item?: LoanItemType) => {
    if (checkAndUpdateOfflinePopupFlag()) {
      setSessionStorage(VENDOR_ID_KEY, item?.vendorId)
      handleClick();
      sendLoanEvent(LOAN_EVENTS_CONST.LOAN_TAB_CLICKED_IN_HOME_PAGE)
    }
  }

  const handleRefresh = () => {
    if (checkAndUpdateOfflinePopupFlag())
      fetchBalance(false, { fetchLoan: true, fetchQB: false })
  }

  return (
    <div className="offers-component">
      {
        isLoanFailed ?
          <div className="h-[72px] mb-20 relative">
            <LoanOfferCardComponent isFailed={isLoanFailed} handleRefreshClick={handleRefresh} />
          </div>
          :
          loanDetails?.length > 0 ?
            <div className="mb-20 relative">

              <Carousel
                items={loanDetails}
                itemRenderer={(item) => {
                  return <LoanOfferCardComponent data={item} handleClick={handleCardClick} />
                }}
              />
            </div>
            :
            null
      }
    </div>
  )
}

export default OffersComponent;