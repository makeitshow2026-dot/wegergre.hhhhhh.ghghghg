import React from "react";
import { useSelector } from "react-redux";
import icons from "../../config/icons";
import { getText } from "../../helpers/translateHelper";
import Modal from "../Modal/Modal";
import { NO_SERVICE_CHARGE_TEXT, TRANSACTION_DETAILS, headings } from "../../data/constants";
import { LOAN } from "../../data/loan";
import { RootState } from "../../Redux";
import { getStyleConfig, isSmallDevice } from "../../utils/commonUtils";

interface Props {
  data: any,
  headerText?: string
  nextFunc?: any;
  closeFunc?: any;
  transactionFee?: any;
  buttonsText?: {
    close: string;
    confirm: string
  }
}

const TransactionDetailsModal = ({ headerText, transactionFee, data, nextFunc, closeFunc, buttonsText }: Props) => {
  const transactionSummaryConfig = useSelector((state: RootState) => state?.config?.launchConfig?.transactionSummaryConfig),
    { continueBtn } = transactionSummaryConfig ?? {},
    { style, label = headings.CONTINUE } = getStyleConfig(continueBtn);

  const { LOAN_REPAYMENT_INFO } = LOAN;

  return (
    <Modal
      isOpen={true}
      onClose={() => { }}
    >
      <div className={`transaction-detail-modal rounded-t-[20px] bg-secondaryBackgroundColor py-16 px-20 w-[100vw] text-textColorPrimary ${isSmallDevice() ? "overflow-y-scroll h-[80vh]" : ""}`}>
      <div id="transaction-details-head" className="heading text-12 font-bold">
          {getText(headerText ?? TRANSACTION_DETAILS)}
        </div>
        {(Number(transactionFee) === 0 || transactionFee === undefined) ? <div className="no-service-charge-ctn mt-20 bg-[#fdf1f1] rounded-sm py-10 px-12 flex items-center ">
          <div className="icon-ctn border border-[#293F55] rounded-[50%] px-4 py-4 bg-white">
            <img className="w-8" src={icons.offerIcn} alt="offer-icn" />
          </div>
          <div className="text-ctn text-10 text-[#293F55] ml-8">
            {getText(NO_SERVICE_CHARGE_TEXT)}
          </div>
        </div> : ''}
        <div className="transaction-details-ctn">
          {data && Object.keys(data).map((key, i) => {
            return (
              <React.Fragment key={i}>
                {data[key] && key !== LOAN_REPAYMENT_INFO ?
                  <div className="detail-ctn flex justify-between items-center py-10  border-b-[0.5px] border-b-[#D8D8D8] mb-4">
                    <div className={`detail-key text-textColorSecondary text-${key === LOAN.REPAYMENT_AMOUNT ? 16 : 12} ${key === headings.PAYABLE_AMOUNT || key === LOAN.REPAYMENT_AMOUNT ? "font-medium" : ""}`}>{getText(key)}</div>
                    <div className="detail-value text-15 w-1/2 text-right break-word" dangerouslySetInnerHTML={{ __html: data[key] }}></div>
                  </div>
                  :
                  null
                }
              </React.Fragment>
            )
          })
          }
        </div>
        {data[LOAN_REPAYMENT_INFO] ? <div className="bg-[#E9F3FC] text-black px-20 py-10 rounded-md text-[12px]" dangerouslySetInnerHTML={{ __html: data[LOAN_REPAYMENT_INFO] }}>
        </div> : null}
        <div className="cta-ctn flex justify-between mt-18">
          {closeFunc ?
            <div className={`close-cta py-13 bg-gunmetalBlue text-whiteColor font-bold rounded text-12 flex-1 text-center`} onClick={closeFunc}>
              {getText(buttonsText?.close ?? headings.CLOSE)}
            </div>
            :
            null
          }
          {nextFunc ?
            <div className={`continue-cta font-bold rounded flex-1 text-center`} style={style} onClick={nextFunc}>
              {getText(buttonsText?.confirm ?? label)}
            </div>
            :
            null
          }
        </div>
      </div>
    </Modal>
  )
}

export default TransactionDetailsModal;