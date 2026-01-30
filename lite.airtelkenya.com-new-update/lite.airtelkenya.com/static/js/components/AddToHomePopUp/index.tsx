import { FC } from "react";
import { useDispatch, useSelector } from "react-redux";

import Modal from "../Modal/Modal";
import { RootState } from "../../Redux";
import { sendGA4Event } from "../../services/ga4";
import { getText } from "../../helpers/translateHelper";
import { updateUserConfig } from "../../helpers/userInfoHelper";
import { updateMayBeLater } from "../../Redux/slices/globalSlice";
import { handleAddToHomeScreen } from "../../helpers/addToHomeHelper";
import { airtelHomeViewIcon, airtelLiteIcn } from "../../config/icons";
import { updateAddtoHomePopToggle } from "../../helpers/commonHelpers";
import { showAddToHomePopUp, getStyleConfig, isDarkModeEnabled } from "../../utils/commonUtils";
import { APP_SETTINGS_ROUTE, HOME_PAGE, SUCCESS_V2 } from "../../routes/routeConstants";
import { ADD_NOW, DONT_ASK_AGAIN_TEXT, EVENT_TYPE, FIRST_TIME_USER_POP_UP_TITLE, MAYBE_LATER_TEXT, REPEATED_USER_POP_UP_TITLE } from "../../data/constants";
import Icon from "../Icon";

interface Props {
  isOpen: boolean;
  onClose?: (...args: any[]) => void;
  from: string;
}

const AddToHomePopup: FC<Props> = ({ isOpen, onClose, from }) => {
  const dispatch = useDispatch(),
    firstTimeUser = useSelector((state: RootState) => state.home?.userInfo?.userConfig?.addToHomeFirstSession),
    addToHomeConfig = useSelector((state: RootState) => state?.config?.launchConfig?.addToHomeConfig),
    { enableAddToHomeV3, addToHomePopUp } = addToHomeConfig ?? {},
    { addBtn, otherBtn } = addToHomePopUp ?? {},
    { label: addBtnLabel = ADD_NOW, style: addBtnStyle } = getStyleConfig(addBtn),
    { style: otherBtnStyle } = getStyleConfig(otherBtn);

  const handleClose = () => {
    dispatchTohidePopUp();
    onClose?.(true);
  }

  const dispatchTohidePopUp = () => {
    updateAddtoHomePopToggle(false);
  }

  const handleAdd = () => {
    dispatchTohidePopUp();
    handleEventCall(from, EVENT_TYPE.ADDNOW);
    handleAddToHomeScreen(from, onClose);
  }

  const handleLater = () => {
    if (!firstTimeUser) {
      handleEventCall(from, EVENT_TYPE.DONTASK);
      updateUserConfig({ saveToHomeDNDEnabled: true }, handleClose);
    } else {
      dispatch(updateMayBeLater({ mayBeLater: true }));
      handleEventCall(from, EVENT_TYPE.LATER);
      handleClose();
    }
  }

  const handleEventCall = (from: string, eventType: string) => {
    if (from === SUCCESS_V2) {
      sendGA4Event({ category: from, action: `savephone_trxpage_${eventType}_clicked` });
    } else if (from === APP_SETTINGS_ROUTE) {
      sendGA4Event({ category: from, action: `savephone_exitpage_${eventType}_clicked` });
    } else if (from === HOME_PAGE) {
      sendGA4Event({ category: from, action: `savephone_homepage_clicked` });
    }
  }

  return (
    <Modal
      isOpen={isOpen && showAddToHomePopUp()}
      onClose={() => { }}
    >
      <div  id="add-to-homepopup" className="transaction-detail-modal relative bg-secondaryBackgroundColor py-16 px-20 w-[100vw]">
        <div className="close-icn absolute right-8 top-8" onClick={handleClose}>
          <Icon name={isDarkModeEnabled() ? "ic_close_white" : "ic_close"} height={24} width={24} />
        </div>
        <div className="main-ctn flex mt-[20px]">
          {!enableAddToHomeV3 ? <div className="relative">
            <img className="w-75" src={airtelLiteIcn} alt="am-barred" />
          </div> : null}
          <div>
            <div className={`main-heading font-semibold ml-10 text-16 text-melanzaneColor ${enableAddToHomeV3 ? "w-[100%]" : "w-[90%]"}`}>
              {firstTimeUser ? getText(FIRST_TIME_USER_POP_UP_TITLE) : getText(REPEATED_USER_POP_UP_TITLE)}
            </div>
            <div className={`mt-[15px] ${enableAddToHomeV3 ? "ml-[10px]" : "ml-[15px]"}`}>
              <img className="w-[100%] h-[110px] rounded" src={airtelHomeViewIcon} alt="am-barred" />
            </div>
          </div>
        </div>
        <div className="cta-ctn flex mt-18 justify-end">
          <div className={`font-bold text-center ${enableAddToHomeV3 ? "" : "text-gray-400"}`} style={otherBtnStyle} onClick={handleLater}>{firstTimeUser ? getText(MAYBE_LATER_TEXT) : getText(DONT_ASK_AGAIN_TEXT)}</div>
          <div className={`${enableAddToHomeV3 ? "" : "bg-[#0d81f8]"} font-bold rounded text-14 text-center`} style={addBtnStyle} onClick={handleAdd} id="add-to-homescreen">{getText(addBtnLabel)}</div>
        </div>
      </div>
    </Modal>
  )
}

export default AddToHomePopup;