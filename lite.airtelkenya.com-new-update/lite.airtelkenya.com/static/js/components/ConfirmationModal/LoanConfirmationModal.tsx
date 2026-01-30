import { ReactElement } from "react";

import Modal from "../Modal/Modal";
import icons from "../../config/icons";
import { headings } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import Icon from "../Icon";
import { isSmallDevice } from "../../utils/commonUtils";
interface Porps {
  isModalOpen: boolean;
  heading: string;
  closeModal: () => void;
  handleNext: () => void;
  pointsArray: number[];
  render: (item: number) => ReactElement
}

const LoanConfirmationModal = ({ isModalOpen, closeModal, heading, handleNext, pointsArray, render }: Porps) => {

  return (
    <>
      {
        <Modal
          isOpen={isModalOpen}
          onClose={() => { }}
        >
          <div className={`secure-sms-main-modal-ctn bg-secondaryBackgroundColor w-[100vw] rounded-t-[20px] p-26 text-textColorPrimary ${isSmallDevice() ? "h-[90vh] overflow-y-scroll" : ""}`}>
            <div className="icn-heading-ctn flex justify-between items-start">
              <div className="main-heading text-gunmetalBlue text-18 font-bold w-80%">
                {getText(heading)}
              </div>
              <div className="close-icon" onClick={closeModal}>
                <Icon name="ic-red-close" />
              </div>
            </div>
            <div className="icn-ctn flex justify-center">
              <img src={icons.loanConfirmIcn} alt="icn" />
            </div>
            <div>
              <div className="points-ctn text-grayishBrown text-14">
                {pointsArray.map((item: number) => {
                  return <div key={`bullet_points_${item}`} className="point flex mb-20">
                    <div className="icn mr-10">
                      <Icon className="min-w-24" name="ic_check" width={24} height={24} />
                    </div>
                    {render(item)}
                  </div>
                })}
              </div>
            </div>
            <div className="secure-sms-proceed-cta block rounded-[4px] bg-charcoalBlue text-whiteColor py-12 text-center font-bold text-18" onClick={handleNext}>
              <span className="secure-sms-text">
                {getText(headings.CONTINUE)}
              </span>
            </div>
          </div>


        </Modal >
      }
    </>
  )
}

export default LoanConfirmationModal;