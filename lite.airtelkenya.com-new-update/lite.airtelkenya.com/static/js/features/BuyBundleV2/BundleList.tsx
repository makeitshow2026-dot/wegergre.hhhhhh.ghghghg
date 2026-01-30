import { useState } from "react";
import { useSelector } from "react-redux";
import { Pack } from "./interface";
import { EN, headings } from "../../data/constants";
import { LESS, MORE } from "../../data/globals";
import { checkMicrositeBannerEnable, parseBenefitMsg } from "./buyBundleHelper";
import { RootState } from "../../Redux";
import { getUserLang, isSmallDevice } from "../../utils/commonUtils";
import useIsTextOverflow from "../../hooks/useIsTextOverflow";
import useText from "../../hooks/useText";

interface Props {
  packsData: Pack;
  onSelectPack: (data: any) => void;
  activeTab?: string;
}

export default function BundleList({ packsData, onSelectPack, activeTab }: Props) {
  const [showAll, setShowAll] = useState<boolean>(false);
  const buyBundleConfig = useSelector((state: RootState) => state?.config?.launchConfig?.buyBundleConfig);
  const { price, packName, validity, currency } = packsData;
  const showMicrositeBanner = checkMicrositeBannerEnable(packsData);
  const beniftMsg = parseBenefitMsg(packsData);
  const [textRef, isOverflowing] = useIsTextOverflow();
  const { getText } = useText();

  const handleShowMoreAndLess = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    setShowAll(!showAll)
  }
  const smallDevice = isSmallDevice();

  const renderExpansionTextUI = (text: string, style: string = "") => {
    return <span className={`text-12 text-skyBlueColor font-bold cursor-pointer ${style} ${smallDevice && getUserLang() !== EN ? "w-[56px]" : "w-fit"}`} onClick={handleShowMoreAndLess}> {getText(text)}</span>
  }


  return (
    <>
      <div tabIndex={0} className="bundle_list_item mt-[20px] bundle-card rounded-[10px] shadow-[0_3px_12px_#0000001C] flex border-l-[8px] border-dimGray overflow-hidden" onClick={() => onSelectPack({ ...packsData, ...beniftMsg?.[0] })}>
        <div className={`bundle_list_item_left w-[60%] bg-whiteColor  xs:w-[65%] ${smallDevice ? "!w-[65%]" : ""}`}>
          <div className="flex items-end">
            <span ref={textRef} className={`text-12 text-textColorSecondary font-[500] pl-10 pr-2 inline-block pt-[10px] ${!showAll ? "w-[75%] truncate" : "w-auto"}`}>
              {packName ? `${packName} ${getText(headings.VALID_FOR)} ${validity}` : null}
              {showAll ? renderExpansionTextUI(LESS) : null}
            </span>
            {!showAll && isOverflowing ? renderExpansionTextUI(MORE, "pr-4") : null}
          </div>
          <div className="flex flex-wrap min-h-[24px]">
            {beniftMsg?.length ? beniftMsg?.map((item: any, idx) => {
              return (
                (activeTab === buyBundleConfig?.tabsId?.[2]?.heading) ? (
                  <div className="px-[8px] py-[10px]" key={idx}>
                    <span className={`text-[28px] xs:text-[22px]  xss:text-[20px] text-crimsonRed font-[700] leading-[20px] block ${smallDevice ? "!text-[20px]" : ""}`}> {item?.value} </span>
                    <span className="text-[13px] text-crimsonRed font-[500] leading-[14px block"> {item?.unit}  </span>
                  </div>
                ) : (
                  <div className="px-[10px] py-[10px]" key={idx}>
                    <span className="text-[24px] xs:text-[22px]  xss:text-[20px] text-crimsonRed font-[700] leading-[20px] block">{item?.value} {item?.unit}</span> </div>
                )
              )
            }) : null}
          </div>
          <p className="text-[12px] text-textColorPrimary font-[700] bg-lightSilver px-[10px] py-[5px]">
            {getText(headings.VALIDITY)} : {validity}
          </p>
        </div>
        <div className={`bundle_list_item_right bg-[#BE1C30] flex flex-col items-center w-[40%] xs:w-[35%] ${showMicrositeBanner ? "justify-between pb-15" : "justify-center"} ${smallDevice ? "!w-[35%]" : ""}`}>
          {showMicrositeBanner ?
            <div className="microsite-banner-ctn text-white text-11 items-center bg-[#0980FD] px-5 py-2 rounded-bl-[10px] rounded-tr-[10px] ml-auto">
              {getText(buyBundleConfig?.microSiteConfig?.bannerText)}
            </div>
            : null
          }
          <div className="currency-price-ctn flex items-center flex-col">
            <span className={`text-[#fff] font-[800] block leading-[16px] pb-[10px] text-[32px]  xs:text-[28px] xss:text-[25px] ${smallDevice ? "!text-[24px]" : ""}`}>
              {price}
            </span>
            <span className="text-[16px] text-[#fff] font-[800] block leading-[18px]">
              {currency}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

