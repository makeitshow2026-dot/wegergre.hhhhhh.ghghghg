import React, { useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../../Redux";
import { getText } from "../../../helpers/translateHelper";
import { handleAddToHomeScreen } from "../../../helpers/addToHomeHelper";
import { ACCESS_TO_THIS_FREE, OFFLINE_MODE, LAST_UPDATED_OFFLINE, SAVE_APP_TO_PHONE_TEXT, ADD_TO_HOMEV2, ADD_TO_HOMEV3 } from "../../../data/constants";
import { sendGA4Event } from "../../../services/ga4";
import { HOME_PAGE } from "../../../routes/routeConstants";
import { checkIos, getIsGuestUser, getStyleConfig, showAddToHomePopUp } from "../../../utils/commonUtils";
import { getParsedDate, toggleShowIOSScreenStatus } from "../../../helpers/commonHelpers";

const FreeAccessDetailsComponents = () => {

  const balance = useSelector((state: RootState) => state.balance.balance),
    event = useSelector((state: RootState) => state?.globalStore?.athsEvent) || {},
    isOnline = useSelector((state: RootState) => state?.globalStore?.isOnline),
    { isEnable = false, betaCode = '' } = useSelector((state: RootState) => state?.config?.launchConfig?.offlineConfig) ?? {},
    { enableAddToHomeV3, dashboard } = useSelector((state: RootState) => state?.config?.launchConfig?.addToHomeConfig) ?? {},
    isDesktopView = useSelector((state: RootState) => state.globalStore.isDesktopView),
    { addToHomeBtn } = dashboard ?? {},
    { style, label = ADD_TO_HOMEV3 } = getStyleConfig(addToHomeBtn),
    isGuestUser = getIsGuestUser();

  useEffect(() => { }, [event])

  const addToHomeCallback = () => {
    checkIos() && toggleShowIOSScreenStatus(true);
  }
  const handleAddToHomeClick = () => {
    sendGA4Event({ category: "Dashboard", action: "savephone_homepage_clicked" });
    handleAddToHomeScreen(HOME_PAGE, addToHomeCallback);
  }

  return <>
    {isOnline ? (
      <div className="flex justify-center relative flex-col">
        <div id="free-access-details" className={`w-full text-center text-[#fff] py-4 text-14 font-medium px-4 ${enableAddToHomeV3 ? `${showAddToHomePopUp(true) ? "pb-[4%]" : !isGuestUser ? "mt-4" : ""} bg-[#C51E37]` : "bg-[#2C8BEF]"}`}>
          <div>{getText(ACCESS_TO_THIS_FREE)}</div>
          {!enableAddToHomeV3 && !isDesktopView && showAddToHomePopUp(true) ? <span className="font-light">{getText(SAVE_APP_TO_PHONE_TEXT)} <button className="bg-white border rounded h-24 text-12 mx-6 px-4 font-bold text-[#c51e37]" id="add-to-homescreen" onClick={handleAddToHomeClick}>{getText(ADD_TO_HOMEV2)}</button></span> : null}
        </div>
        {enableAddToHomeV3 && !isDesktopView && showAddToHomePopUp(true) ? <div className=" text-center translate-y-[-50%] mb-8"><button className={`rounded font-bold`} style={style} id="add-to-homescreen" onClick={handleAddToHomeClick}>{getText(label)}</button></div> : null}
      </div>
    ) : !isEnable ? <div className="w-full bg-[#601EEE] text-center text-[#fff] py-4 text-12 ">
      {" "}
      <strong className="uppercase font-[800]">
        {getText(OFFLINE_MODE)} :{" "}
      </strong>
      {balance.offlineTimeStamp ? (
        <span className="font-[500] text-13">
          {" "}
          {getText(LAST_UPDATED_OFFLINE, getParsedDate(balance?.offlineTimeStamp))}
        </span>
      ) : null}
    </div> : null
    }
  </>
}

export default FreeAccessDetailsComponents;