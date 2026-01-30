import React from "react"
import Modal from "../../../components/Modal/Modal"
import { DISMISS } from "../../../data/globals";
import { EXIT_CONFIRMATION_CONST } from "../../../data/constants";
import useText from "../../../hooks/useText";
import { useScrollLock } from "usehooks-ts";

interface IPropsExitConf {
  isOpen: boolean;
  handleClose: (flag: boolean) => void
}
const ExitConfirmationPopup = ({ isOpen, handleClose }: IPropsExitConf) => {
  const { getText } = useText()
  const handleCloseModal = () => {
    window.history.pushState({}, document.title, window.location.href);
    handleClose(false);
  }

  useScrollLock();

  return <Modal
    isOpen={isOpen}
  >
    <div className="exit-confirmation-popup-main w-[100vw] h-[300px] top-[calc(50%-150px)] fixed text-textColorPrimary">
      <div className="exit-confirmation relative bg-secondaryBackgroundColor mx-30 flex flex-col rounded-md gap-10 px-24">
        <div className="flex flex-col gap-20 py-18 text-14">
          {getText(EXIT_CONFIRMATION_CONST.EXIT_CONFIRMATION_DESC)}
        </div>
        <div className='flex justify-end font-bold pb-18 text-16' onClick={handleCloseModal}>
          {getText(DISMISS)}
        </div>
      </div>
    </div>
  </Modal>
}

export default React.memo(ExitConfirmationPopup)