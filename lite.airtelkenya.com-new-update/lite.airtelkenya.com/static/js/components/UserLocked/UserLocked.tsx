import { useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import icons, { securityQuestionsIcn } from "../../config/icons";
import { getText } from "../../helpers/translateHelper";
import { buyBundle, HOME_PAGE, recharge } from "../../routes/routeConstants";
import { sendGA4Event } from "../../services/ga4";
import { AIRTEL_SHOP, CUSTOMER_CARE, DOCUMENT_ID_ERROR_TEXT, INVALID_DOCUMENT_ID, INVALID_SECURITY_ANSWER, SECURITY_ANSWER_ERROR_TEXT } from "../../data/constants";
import { openDialerWithNumber } from "../../utils/commonUtils";
import Icon from "../Icon";

export const UserLocked = ({ locData }: any) => {
  const amProfile: any = useSelector((state: RootState) => state.home.amProfile) || {},
    basicConfig = useSelector((state: RootState) => state.config.basicConfig),
    locateUsLink = useSelector((state: RootState) => state.config?.launchConfig?.locateUsLink);

  useEffect(() => {
    triggerGAEvents();
  }, [])

  const triggerGAEvents = () => {
    let actionStr = "";
    // Page where use see locked info
    switch (locData?.from) {
      case recharge.RECHARGE:
        actionStr = "pinlocked_airtimerecharge_viewed";
        break;
      case buyBundle.BUNDLE_MENU:
        actionStr = "pinlocked_buybundles_viewed";
        break;
      case HOME_PAGE:
      default:
        actionStr = "pinlocked_homescr_viewed";
        break;
    }
    sendGA4Event({ category: "amPinLocked", action: actionStr });

    // AM locked reason
    if (amProfile?.lockInfo?.lockedBy === INVALID_DOCUMENT_ID) {
      sendGA4Event({ category: "amPinLocked", action: "pinlocked_invalid_document_id" });
    } else if (amProfile?.lockInfo?.lockedBy === INVALID_SECURITY_ANSWER) {
      sendGA4Event({ category: "amPinLocked", action: "pinlocked_invalid_security_answer" });
    }
  }

  const callCCClick = () => {
    openDialerWithNumber(`tel:${basicConfig.ussdAMCode}`, "_self");
    sendGA4Event({ category: "amPinLocked", action: "pinlocked_callcc_clicked" });
  }

  return (
    <div className="am-wallet-locked flex flex-col">
      <div
        className={`main-ctn flex`}
      >
        <div className="logo-ctn relative top-[-3px] rounded-[50%] h-40 p-12 bg-[#eeeef5] flex justify-center items-center">
          <Icon
            className="w-18"
            name={securityQuestionsIcn}
            width={16}
          />
        </div>
        <div
          id="incorect-doc-id-sq-heading" className={`main-heading ml-10 text-16 text-textColorPrimary w-[90%] font-medium`}
        >
          {
            amProfile?.lockInfo?.lockedBy === INVALID_DOCUMENT_ID
              ? getText(DOCUMENT_ID_ERROR_TEXT)
              : getText(SECURITY_ANSWER_ERROR_TEXT)
          }
        </div>
      </div>
      <div className="cta-ctn flex justify-between mt-16 text-15 font-[800] text-[#3482F5]">
        <button className="airtel-shop-cta flex justify-center bg-[#C51E37] w-full rounded-[5px] text-white mr-5 py-12" onClick={() => openDialerWithNumber(locateUsLink, "_blank")}>
          <Icon
            className="w-18 mr-10"
            name={icons.airtelShopIcn}
            width={18}
          />
          {getText(AIRTEL_SHOP)}
        </button>
        {
          amProfile?.lockInfo?.lockedBy === INVALID_DOCUMENT_ID && (
            <button id="user-locked-customer-care-btn" className="cc-cta flex justify-center bg-[#C51E37] w-full rounded-[5px] text-white ml-5 py-12" onClick={callCCClick}>
              <Icon
                className="w-18 mr-10"
                name={icons.callCCIcn}
              />
              {getText(CUSTOMER_CARE)}
            </button>
          )
        }
      </div>
    </div>
  )
}
