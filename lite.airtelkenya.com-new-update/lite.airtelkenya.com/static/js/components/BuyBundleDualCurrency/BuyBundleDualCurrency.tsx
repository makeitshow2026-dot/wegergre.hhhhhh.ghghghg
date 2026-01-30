import { getText } from "../../helpers/translateHelper";
import { headings } from "../../data/constants";
import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { ToggleCurrency } from "../ToggleCurrency";
import { useDispatch } from "react-redux";
import { useState } from "react";
import { Header } from "../Header";
import icons from "../../config/icons";
import { callConvertCurrency } from "../../Redux/slices/paymentSlice";
import { getAmmountInUSD } from "../../utils/commonUtils";
import { BUY_BUNDLE_EVENTS } from "../../data/events";
interface bundleProps {
    data: any;
    closeModal: () => void;
    handleNext: (currency: string, amount: string) => void;
}
export const BuyBundleDualCurrency = ({ data, closeModal, handleNext }: bundleProps) => {
    const currencyNames = useSelector((state: RootState) => state.config?.basicConfig?.currency)
    const [currency, setCurrency] = useState<string>(currencyNames[1]);
    const [amount, setAmount] = useState<string>(getAmmountInUSD(data?.amount))

    const dispatch = useDispatch();

    const handleCurrency = (updatedCurrency: string) => {
        if (updatedCurrency === currencyNames[0])
            callCurrencyConverter(currency, updatedCurrency)
        else {
            setAmount(getAmmountInUSD(data?.amount));
            setCurrency(updatedCurrency);
        }
    }

    const callCurrencyConverter = (fromCurrency: string, toCurrency: string) => {
        const payload = {
            data: {
                fromCurrency,
                toCurrency,
                amount
            },
            successCallback: (data: any) => {
                setAmount(data?.convertedAmount);
                setCurrency(toCurrency)
            },
        }
        dispatch(callConvertCurrency(payload));
    }

    const handleBack = () => {
        closeModal();
    }

    const handleClickNext = () => {
        handleNext(currency, amount);
    }

    return (<>
        <div className="modal-main dual-currency-popup fixed inset-0 z-50 bg-backgroundColor items-center justify-center h-[100vh] w-full">
            <Header clickHandler={handleBack} text={getText(headings.BUNDLE_PURCHASE_TEXT)} icon={icons.backWhite} />
            <div className="shadow-[0_3px_12px_#0000002C] p-16 m-16 rounded-t-[10px] bg-secondaryBackgroundColor">
                <div className="flex flex-row justify-between pb-30 text-textColorPrimary">
                    <div className="font-semibold">{getText(headings.BUNDLE_NAME)}</div>
                    <div className="flex flex-col">
                        <div className="flex justify-end text-right">{data.packName}</div>
                        <div className="text-right">{`(${data.benefitsMsg})`}</div>
                    </div>

                </div>
                <div className="flex relative items-center pb-5 border-b border-[#707070]">
                    <span className="text-16 text-[#E60914]  block font-[500] relative min-w-[36px]">{currency}</span>
                    <input id="buy-bundle-amount" className="form-control placeholder-textColorPrimary text-22 block font-[500] min-w-0 opacity-50 bg-secondaryBackgroundColor text-textColorPrimary" type="text" value={amount} placeholder="0.00" maxLength={10} disabled />
                    <span className="block  right-0  top-[-3px] absolute"><ToggleCurrency handleCurrencyChange={handleCurrency} defaultCurrency={currency} from={BUY_BUNDLE_EVENTS.BUY_BUNDLE} event={`${BUY_BUNDLE_EVENTS.PAYMENT_MODE_SELECTED_AM_}<currency>`} /></span>
                </div>
                <div className={`next-button text-whiteColor w-full mt-30 rounded-[4px] h-[45px] flex items-center justify-center text-14 font-[800] bg-textColorSecondary`} onClick={handleClickNext}>
                    {getText(headings.NEXT)}
                </div>
            </div>

        </div>

    </>
    )
}