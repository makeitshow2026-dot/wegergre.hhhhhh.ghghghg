import { useEffect } from "react";

import useText from "../../hooks/useText";
import { RETRY } from "../../data/constants";
import Modal from "../../components/Modal/Modal";
import { sendGA4Event } from "../../services/ga4";
import Button from "../../components/Button/Button";
import { WIFI_MODAL_CONSTANT } from "../../data/login";
import { simIcn, wifiBoxIcn } from "../../config/icons";
import { eventCategory, HE_LOGIN_EVENTS } from "../../data/events";
import Icon from "../../components/Icon";
import { useScrollLock } from "usehooks-ts";

interface IPropsWifiModal {
  handleClose: () => void;
  handleClick: () => void;
  isLoading: boolean;
}
const WifiModal = ({ handleClose, handleClick, isLoading }: IPropsWifiModal) => {
  const { getText } = useText();
  const { WIFI_STEP1_TEXT, WIFI_STEP2_TEXT, RETRYING, FOLLOW_STEPS_BELOW, EASY_LOGIN, CELLULAR } = WIFI_MODAL_CONSTANT;

  useScrollLock()
  useEffect(() => {
    let windowObj: any = window;
    let connection = windowObj?.navigator?.connection;
    const handleChange = (event: any) => {
      if (event.target.type === CELLULAR) {
        handleClick();
      }
    }
    connection?.addEventListener('change', handleChange);
    return () => {
      connection?.removeEventListener('change', handleChange);
    }
  }, [])

  const handleCloseClick = () => {
    handleClose();
  }
  const handleButtonClick = () => {
    sendGA4Event({ category: eventCategory.HE_LOGIN, action: HE_LOGIN_EVENTS.he_retry_wifi, label: HE_LOGIN_EVENTS.he_retry_wifi });
    handleClick();
  }

  return (<>
    <Modal
      isOpen={true}
    >
      <div className="font-[Tondo] transaction-detail-modal rounded-t-[20px] bg-secondaryBackgroundColor py-16 px-20 w-[100vw] text-textColorPrimary">
        <div className="flex flex-col pl-15 py-10 gap-10">
          <div className="flex flex-row justify-between">
            <div className="flex-col gap-5">
              <div className="heading text-[16px] font-bold">
                {getText(EASY_LOGIN)}
              </div>
              <div className="text-[12px]">
                {`${getText(FOLLOW_STEPS_BELOW)} :`}
              </div>
            </div>
            <div tabIndex={0} className="bg-vividRed rounded-[50%] h-22" onClick={handleCloseClick}>
              <Icon name={"ic_close_white"} width={24} height={24} />
              {/*it should be removed*/}
            </div>
          </div>
          <div className="text-[14px] flex flex-row  items-center">
            <Icon className="mr-10 min-w-24" name={wifiBoxIcn} width={24} height={24} />
            <div className="mt-5">{getText(WIFI_STEP1_TEXT)}</div>
          </div>
          <div className="text-[14px] flex flex-row items-center">
            <Icon className="mr-10 min-w-24" name={simIcn} width={24} height={24} />
            <div>{getText(WIFI_STEP2_TEXT)}</div>
          </div>
        </div>
        <Button
          text={isLoading ? `${getText(RETRYING)}...` : getText(RETRY).toUpperCase()}
          handleClick={handleButtonClick}
          customStyle="w-full rounded-[5px] p-[12px] mt-[16px] text-[14px] bg-vividRed text-white font-bold"
          isIcnReq={true}
        />
      </div>
    </Modal>
  </>)
}

export default WifiModal 