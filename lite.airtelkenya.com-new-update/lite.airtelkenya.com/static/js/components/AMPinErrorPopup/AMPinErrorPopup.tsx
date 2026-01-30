import { useSelector } from "react-redux";

import Modal from "../Modal/Modal";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import icons, { amWarningIcn } from "../../config/icons";
import { isDarkModeEnabled } from "../../utils/commonUtils";
import { AIRTEL_SHOP, AM_FORGOT_ERROR_TEXT } from "../../data/constants";
import Icon from "../Icon";

const AMPinErrorPopup = ({ handleClose }: any) => {
  const locateUsLink = useSelector((state: RootState) => state.config?.launchConfig?.locateUsLink);

  return (
    <Modal
      isOpen={true}
      onClose={() => { }}
    >
      <div className="am-pin-set-error-popup-main w-[100vw] h-[300px] top-100 fixed">
        <div className="am-pin-set-wrapper relative bg-secondaryBackgroundColor mx-30 flex flex-col p-20 items-center rounded">
          <div className="close-icn absolute top-20 right-20" onClick={handleClose}>
            <Icon name={isDarkModeEnabled() ? "ic_close_white" : "ic_close"} height={24} width={24} />
          </div>
          <div className="warning-icn mt-20">
            <Icon className="" name={amWarningIcn} width={68} height={60} />
          </div>
          <div className="description-tex mt-18 text-14 text-greenishBrown text-center">
            {getText(AM_FORGOT_ERROR_TEXT)}
          </div>
          <div className="airtle-shp-cta-ctn mt-15 flex justify-center items-center w-full">
            <a className="airtel-shp-cta text-white bg-[#293F55] py-12 px-16 font-medium text-12 rounded flex items-center" rel="noopener noreferrer" target="_blank" href={locateUsLink}>
              <Icon
                className="w-18 mr-10"
                name={icons.airtelShopIcn}
                height={16}
              />
              {getText(AIRTEL_SHOP)}
            </a>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default AMPinErrorPopup;