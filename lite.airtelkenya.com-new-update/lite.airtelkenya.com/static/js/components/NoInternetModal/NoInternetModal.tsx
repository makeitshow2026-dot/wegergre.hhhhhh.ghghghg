import Divider from "../Divider";
import Modal from "../Modal/Modal";
import { NO_INTERNET_TEXT, RETRY } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import Icon from "../Icon";
import { isSmallDevice } from "../../utils/commonUtils";

interface IPropsNoInternetModal {
  handleClose?: () => void;
  handleRefresh?: () => void
}

const NoInternetModal = ({ handleClose, handleRefresh }: IPropsNoInternetModal) => {

  const handleRetry = () => {
    handleRefresh?.()
  }

  const handleCloseModal = () => {
    handleClose?.()
  }
  return (
    <Modal
      isOpen={true}
      onClose={handleCloseModal}
    >
      <div className={`am-pin-set-error-popup-main w-[100vw] h-[300px] ${isSmallDevice() ? "top-[calc(50%-116px)]" : "top-[calc(50%-150px)]"} fixed text-textColorPrimary`}>
        <div className="am-pin-set-wrapper relative bg-secondaryBackgroundColor mx-30 flex flex-col items-center rounded">
          <div className="flex flex-col gap-20 p-10 items-center">
            <div className="warning-icn mt-20">
              <Icon className="" name={"no_internet_icn"} height={73} width={73} />
            </div>
            <div className="px-25 text-center">
              {getText(NO_INTERNET_TEXT.NO_INTERNET)}
            </div>
          </div>
          <Divider />
          <div className="flex justify-center items-center w-full pb-15" onClick={handleRetry}>
            {getText(RETRY)}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default NoInternetModal;