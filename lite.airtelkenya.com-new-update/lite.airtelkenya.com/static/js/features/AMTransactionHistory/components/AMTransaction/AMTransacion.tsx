import icons from "../../../../config/icons";
import { getText } from "../../../../helpers/translateHelper";
import { getTransactionLabel } from "../../helpers/AMTransactionHistoryHelper";
import { DATE_FORMAT } from "../../../../data/constants";
import { getLang } from "../../../../utils/commonUtils";
import Icon from "../../../../components/Icon";
import dayjs from "dayjs";
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc)

interface Props {
  key: number;
  txn: any;
  dateFormat?: string
}
const AMTransaction = ({ key, txn, dateFormat = DATE_FORMAT }: Props) => {
  const lang = getLang()
  const { label, name } = getTransactionLabel(txn, 'history');
  const txnName = txn?.name || name;
  return (
    <div key={key} className="am-transcation  transaction-ctn flex justify-between items-center pt-10  sm:max-w-lg  sm:pl-10  ml-10 my-10">
      <div className="icn-ctn w-[15%]">
        <Icon name={txn.transactionType == 'MR' ? icons.amCreditIcon : icons.amDebitIcon} className="rounded-[4px]" />
      </div>
      <div className="flex justify-between w-[85%]  pb-8">
        <div className={`text-left space-y-2 sm:text-left w-[50%] ${txnName ? '' : 'flex items-center'}`}>
          <div className="text-13 text-textColorSecondary truncate am-transaction-paid-to"> {txn?.label ?? getText(label)}</div>
          {txnName ? <div className="font-medium text-13 text-textColorSecondary truncate am-transaction-payer-name"> {txn?.name ?? name}</div> : null}
        </div>
        <div className="text-right mr-26 space-y-2 sm:text-right"> <span className={`font-medium text-13 ${txn.transactionType == 'MR' ? 'text-green-800' : 'text-red-500'} am-trans-hist-currency`}> {txn.payeeCurrency} </span><span className="am-trans-hist-currency-val text-textColorSecondary text-16 font-medium">{txn.amount}</span>
          <div className="date-ctn text-10 text-midnightExpress">{dayjs.utc(txn.transactionDate).local().locale(lang).format(dateFormat)}</div>
        </div>
      </div>
    </div>
  )
}

export default AMTransaction;