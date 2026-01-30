import icons from "../../config/icons"
import useText from "../../hooks/useText"
import { NO_RECORDS_FOUND, NO_TRANSACTION_ID } from "../../data/constants";

interface IPropsNoRecord {
  id?:string
  text?: string;
  description?: string
}
const NoRecordFound = ({id=NO_TRANSACTION_ID, text, description = '' }: IPropsNoRecord) => {
  const { getText } = useText();

  return <div id={id} className="transaction-card shadow-[0px_0px_9px_#00000029] p-14  rounded-lg bg-secondaryBackgroundColor text-primaryBlack m-10">
    <div className="no-transaction-found-cta">
      <div className="no-transaction my-16 text-center flex flex-col justify-center items-center">
        <div className="icn-ctn">
          <img src={icons.noLoanTransactionsIcn} alt="no_txn" height={'119px'} width={'101px'} />
        </div>
        <div className="heading text-textColorPrimary text-14 font-bold mt-24">
          {getText(text ?? NO_RECORDS_FOUND)}
        </div>
        {description !== '' ? <div className="w-[50%] text-[12px] text-textColorSecondary mt-8">
          {getText(description)}
        </div> : null}
      </div>
    </div>
  </div>
}

export default NoRecordFound