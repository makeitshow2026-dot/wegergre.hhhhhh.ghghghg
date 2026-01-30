import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../../../Redux";
import { getText } from "../../../../helpers/translateHelper";
import BlurredComponent from "../BlurredComponent";
import { getPhoneNumberFromLs, isAmServiceAvailable, checkAndUpdateOfflinePopupFlag, isDarkModeEnabled, isSmallDevice } from "../../../../utils/commonUtils";
import { callFetchTransactions, setMaskedAmTransaction } from "../../../../Redux/slices/amSlice";
import { ic_blue_frwd } from "../../../../config/icons";
import { useNavigate } from "react-router-dom";
import { airtelMoney, TRANSACTION_DETAILS_ROUTE } from "../../../../routes/routeConstants";
import AMTransaction from "../AMTransaction/AMTransacion";
import { AMPinModal } from "../../../../components/AMPinModal";
import { sendGA4Event } from "../../../../services/ga4";
import { isPinset, isResetPinEnable, isLockedUser, isPayXEnabled, isAmHistoryDisable } from "../../../../helpers/commonHelpers";
import ServicesDown from "../../../../components/ServicesDown";
import { ODS_DOWN_ERROR_TEXT } from "../../../../data/constants";
import Icon from "../../../../components/Icon";
import dayjs from "dayjs";

const AMHistoryWidget = () => {
  const transactionData = useSelector((state: RootState) => state.amStore.transactions),
    isHistoryFetched = useSelector((state: RootState) => state.amStore.isHistoryFetched),
    isAmMasked = useSelector((state: RootState) => state.amStore.isAmMasked),
    isAMTranscationMasked = useSelector((state: RootState) => state.amStore.isAMTranscationMasked),
    amBarred = useSelector((state: RootState) => state?.home?.amProfile?.userBarred),
    amAccountActive = useSelector((state: RootState) => state.home.amProfile?.accountStatus?.isActive === false ? state.home.amProfile?.accountStatus?.isActive : true),
    amProfile = useSelector((state: RootState) => state.home.amProfile),
    [showAMPinPopup, setShowAMPinPopup] = useState<boolean>(false),
    [odsFailedFlag, setOdsFailedFlag] = useState<boolean>(false),
    startDate = dayjs().subtract(7, 'd'),
    endDate = dayjs(),
    dispatch = useDispatch(),
    navigate = useNavigate();

  function fetchTransactions() {
    dispatch(callFetchTransactions(getTransactionPayload()));
    dispatch(setMaskedAmTransaction(false));
  }

  function getTransactionPayload() {
    return ({
      data: {
        "msisdn": getPhoneNumberFromLs(),
        "startDate": startDate,
        "endDate": endDate
      },
      callback: () => {
        sendGA4Event({ category: "AM history widget", action: "am_txhistory_homescr_viewed" })
      },
      errorCallback: (responce: any) => {
        setOdsFailedFlag(true)
      }
    })
  }

  function gotoTransactionPage() {
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate(airtelMoney.TRANSACTION_HISTORY);
      sendGA4Event({ category: "AM history widget", action: "am_txhistory_homescr_seeall_clicked" })
    }
  }

  function toggleAMPinpopup() {
    setShowAMPinPopup(!showAMPinPopup);
  }

  function showPinpopup() {
    if (!isAmMasked)
      fetchTransactions();
    else setShowAMPinPopup(true);
  }


  function handlePinSubmit() {
    fetchTransactions();
    dispatch(setMaskedAmTransaction(false));
    toggleAMPinpopup();
  }

  function selectTransaction(txn: any = {}) {
    if (checkAndUpdateOfflinePopupFlag()) {
      gotoTransactionDetail(txn);
    }
  }

  function gotoTransactionDetail(txn: any = {}) {
    navigate(TRANSACTION_DETAILS_ROUTE, { state: { ...txn } })
  }

  const handleFetchTransactions = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      showPinpopup();
      sendGA4Event({ category: "AM history widget", action: "am_trxhistory_fetch_clicked" });
    }
  }

  return (
    <div className="am-histroy-widget-ctn bg-secondaryBackgroundColor mt-22 py-24 px-16 pr-0 rounded-lg shadow-[0px_0px_9px_#00000029]">
      <div className="am-history-heading-ctn flex justify-between items-center">
        <div id="am-transaction-hist-heading" className="heading text-textColorPrimary text-13 font-medium">
          {getText("AM_TRANSACTIONS")}
        </div>
        {!!isHistoryFetched && !isAMTranscationMasked && !odsFailedFlag &&
          <div id="see-all-btn" className="see-all-ctn flex text-[#3482F5] text-16 p-8 font-medium bg-[#F5F5F8] rounded-l-[10px] items-center" onClick={gotoTransactionPage}>
            {getText("SEE_ALL")}
            <Icon className="ml-4" name={ic_blue_frwd} width={14} height={14} />
          </div>
        }
      </div>
      {odsFailedFlag ? <ServicesDown errorMsg={getText(ODS_DOWN_ERROR_TEXT)} refreshCallback={fetchTransactions} /> :
        <>
          {!isHistoryFetched ?
            <div className="fetch-transaction-ctn relative">
              <BlurredComponent />
              <div className="cta-ctn absolute left-[50%] top-[35%] translate-x-[-50%] transalte-y-[-50%]">
                <div id="am-fetch-transaction" className={`fetch-transaction-cta w-max text-16 text-charcoalBlue font-bold py-8 px-14 border border-charcoalBlue rounded-[5px] ${isAmHistoryDisable() ? "pointer-events-none opacity-50" : ""} mr-16`} onClick={handleFetchTransactions}>
                  {getText("FETCH_TRANSACTIONS")}
                </div>
              </div>
            </div>
            :
            <>
              {!transactionData.length && !isAMTranscationMasked ?
                <div className="no-transaction mt-16 text-center flex flex-col justify-center items-center">
                  <div className="icn-ctn">
                    <Icon name={isDarkModeEnabled() ? "no_transaction_white" : "no_transaction"} width={62} height={80} />
                  </div>
                  <div id="am-hist-no-transaction-found" className="heading text-melanzaneColor text-14 font-medium mt-16">
                    {getText("NO_TRANSACTION_FOUND")}
                  </div>
                  <div className="sub-heading text-melanzaneColor text-12 font-medium pr-16">
                    {getText("NO_TRANSACTION_FOUND_TEXT")}
                  </div>
                </div>
                :
                <div className="transactions-ctn ">
                  <div key="1" onClick={() => selectTransaction(transactionData[0])} className="relative after:content-[''] after:bg-[#D8D8D8] after:h-[1px] after:w-[80%] after:right-0 after:absolute after:bottom-[-4px] after:last:opacity-[0]"><AMTransaction key={transactionData[0].transactionId} txn={transactionData[0]} /></div>
                  {transactionData[1] ?
                    <div key="2" onClick={() => selectTransaction(transactionData[1])} className="relative after:content-[''] after:bg-[#D8D8D8] after:h-[1px] after:w-[80%] after:right-0 after:absolute after:bottom-[-4px] after:last:opacity-[0]"><AMTransaction key={transactionData[1].transactionId} txn={transactionData[1]} /> </div> :
                    null
                  }
                </div>
              }
            </>
          }
        </>
      }
      {showAMPinPopup ?
        <AMPinModal
          closeModal={toggleAMPinpopup}
          handlePinSubmit={handlePinSubmit}
        />
        :
        null
      }
    </div>
  )
}

export default AMHistoryWidget;