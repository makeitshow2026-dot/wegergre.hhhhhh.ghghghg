import { useSelector } from "react-redux";

import Modal from "../Modal/Modal";
import icons from "../../config/icons";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import { isDarkModeEnabled } from "../../utils/commonUtils";
import { headings } from "../../data/constants";
import Icon from "../Icon";

interface Props {
  closeModal: (...args: any[]) => void;
}

const AMBarredPopup = ({ closeModal }: Props) => {
  const locateUsLink = useSelector((state: RootState) => state.config.launchConfig.locateUsLink),
    basicConfig = useSelector((state: RootState) => state.config.basicConfig);
  return (
    <Modal
      isOpen={true}
      className="top-[40%]"
      onClose={() => { }}
    >
      <div className="am-wallet-barred bg-secondaryBackgroundColor rounded-xl relative p-20 pt-30 mx-16 flex flex-col">
        <div className="close-icn absolute right-8 top-8" onClick={closeModal}>
          <Icon name={isDarkModeEnabled() ? "ic_close_white" : "ic_close"} height={24} width={24} />
        </div>
        <div className="main-ctn flex ">
          <div className="logo-ctn relative top-[-3px]">
            <img className="w-[45px] h-[45px]" src={icons.amBarred} alt="am-barred" />
          </div>
          <div className="main-heading ml-10 text-16 text-melanzaneColor w-[90%]">
            {getText(headings.AM_BARRED_TEXT)}
          </div>
        </div>
        <div className="cta-ctn flex justify-between mt-16 text-15 font-[800] text-[#3482F5]">
          <a tabIndex={0} className="locate-shp-cta" target="_blank" href={locateUsLink} rel="noopener noreferrer">{getText(headings.LOCATE_SHOP)}</a>
          <a tabIndex={0} className="call-cc-cta" href={`tel:${basicConfig.ussdAMCode}`}>{getText(headings.CALL_CC)}</a>
        </div>
      </div>
    </Modal>
  )
}

export default AMBarredPopup;