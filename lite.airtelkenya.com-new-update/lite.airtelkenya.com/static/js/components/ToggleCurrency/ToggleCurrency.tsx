import { useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { getIsGuestUser, isDualCurrency } from "../../utils/commonUtils"
import { sendGA4Event } from "../../services/ga4";

interface ToggleCurrencyProps {
    handleCurrencyChange: (currency: string) => void;
    defaultCurrency?: string;
    from: string;
    event?: string;
}

export const ToggleCurrency = ({ handleCurrencyChange, defaultCurrency, from, event }: ToggleCurrencyProps) => {

    const currencyNames = useSelector((state: RootState) => state.config?.basicConfig?.currency)
    const [selectedCurrency, setSelectedCurrency] = useState<string>(defaultCurrency ?? currencyNames?.[0]);

    const handleClick = () => {
        const updatedCurrency = selectedCurrency === currencyNames[0] ? currencyNames[1] : currencyNames[0];
        const currency = updatedCurrency.toLowerCase();
        const action = event?.replace("<currency>", currency) || "";
        sendGA4Event({ category: from, action: getIsGuestUser() ? `g_${action}` : action });
        setSelectedCurrency(updatedCurrency)
        handleCurrencyChange(updatedCurrency)
    }
    return (<>
        {isDualCurrency() ? <div className={`rounded-[7px] min-w-[90px] border border-raspberryRed  h-36 rounded-32 flex items-center justify-center`} onClick={handleClick} >
            <div id="toggle-currency-btn" className={`label text-raspberryRed flex text-center text-16 font-bold pl-5 pr-5`}>
                {currencyNames?.map((item: any) => {
                    return <span key={`currency_${item}`} className={selectedCurrency === item ? "text-whiteColor bg-crimsonRed rounded-[5px] min-w-[40px]" : "min-w-[40px]"} >{item}</span>
                })
                }
            </div>
        </div> : null}</>
    )

}