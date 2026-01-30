import { useEffect, useState } from "react"
import { useSelector } from "react-redux";

import { useScrollLock } from 'usehooks-ts';

import OTPInput from "../OtpInput";
import Modal from "../Modal/Modal";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import icons, { dotIcn, tipIcn } from "../../config/icons";
import { AM_PIN_LENGTH, headings } from "../../data/constants";
import { isDarkModeEnabled, isSmallDevice } from "../../utils/commonUtils";
import Icon from "../Icon";

interface SetPinModalInterface {
  closeModal?: (...args: any[]) => void;
  handlePinSubmit?: (pin: string, callback: (msg: string) => void) => void;
  handleGaEvents?: (type: string) => void;
}

export const SetPinModal = ({ closeModal, handlePinSubmit, handleGaEvents = () => { } }: SetPinModalInterface) => {
  const tipsForSetPin = useSelector((state: RootState) => state?.config?.launchConfig?.tipsForSetPin)
  useScrollLock();

  const [newPin, setNewPin] = useState<string>(""),
    [newPinAdded, setNewPinAdded] = useState<Boolean>(false),
    [isResetPin, setResetPin] = useState<Boolean>(false),
    [errMsg, setErrMsg] = useState<string>("");

  useEffect(() => {
    return (() => {
      setNewPin("");
    });
  }, []);


  const handleOnPinChange = (value: string) => {
    !newPinAdded && setNewPin(value);
    if (!newPin) {
      handleGaEvents(headings.FIRST_TIME_ENTER_PIN)
    }

    setResetPin(false);
    if (errMsg)
      setErrMsg("");
    if (value.length === AM_PIN_LENGTH) {
      if (!validatePin(value) && !newPinAdded) {
        setNewPin("");
        setResetPin(true);
        setErrMsg(getText(headings.PIN_PATTERN_MISMATCH));
        handleGaEvents(headings.PIN_PATTERN_MISMATCH);
      } else {
        checkConfirmPin(value);
      }
    }
  };

  function checkConfirmPin(value: string = "") {
    if (!newPinAdded) {
      setNewPinAdded(true);
      setResetPin(true);
      setErrMsg("");
      handleGaEvents(headings.PIN_INPUT_VALID)
      // sendGA4Event({ category: "set_pin", action: "setpin_pin_input_done" });
      // sendGA4Event({ category: "set_question", action: "setsecurityqn_pin_input_done" });
    } else {
      // sendGA4Event({ category: "set_pin", action: "setpin_confirmpin_input_done" });
      if (value !== newPin) {
        setErrMsg((getText(headings.PIN_MISSMATCH_ERROR)));
        setResetPin(true);
        setNewPinAdded(false);
        setNewPin("");
        handleGaEvents(headings.PIN_MISSMATCH_ERROR)
        // sendGA4Event({ category: "set_pin", action: "setpin_confirm_fail" });
      }
      else {
        // callSetPin();
        handlePinSubmit && handlePinSubmit(newPin, errorCallback)
        // sendGA4Event({ category: "set_pin", action: "setpin_fail" });
      }
    }
  }

  function validatePin(value: string) {
    const regex = /^(?!0000|1111|2222|3333|4444|5555|6666|7777|8888|9999|0123|1234|2345|3456|4567|5678|6789|7890).*$/;
    const pinIsValid = regex.test(value);
    return pinIsValid;
  }

  function errorCallback(message: string) {
    setErrMsg(message);
    setNewPinAdded(false);
    setNewPin("");
    setResetPin(true);
  }

  return (
    <>
      <Modal
        isOpen={true}
        onClose={() => { }}
      >
        <div className={`fixed am-modal-ctn top-[130px] bottom-auto left-0  am-pin-ctn w-[100vw] rounded-[20px] rounded-br-none rounded-bl-none bg-secondaryBackgroundColor flex flex-col items-center pb-20 ${isSmallDevice() ? "h-[100vh] overflow-y-scroll" : " h-[1000px]"}`}>
          {closeModal && <div className="close-icn absolute right-16 top-18" onClick={closeModal}>
            <Icon name={isDarkModeEnabled() ? "ic_close_white" : "ic_close"} width={24} height={24} />
          </div>}
          <div className="lock-icn pt-24">
            <Icon name={icons.lock} width={26} height={32} />
          </div>
          <div className="heading-text pt-16 text-charcoalBlue text-14 font-bold text-center px-46">
            {!newPinAdded ? getText("ENTER_NEW_AM_PIN") : getText("CONFIRM_NEW_AM_PIN")}
          </div>
          {errMsg ?
            <>
              <div className="incorrect-pin-text text-[#EC1B24] text-center text-13 font-bold px-20 py-10 mb-14">
                {errMsg}
              </div>
            </>
            :
            null
          }
          <div className="am-pin-wrapper pt-20 pb-16">
            <OTPInput autoFocus isNumberInput length={4} className="pin-ctn ml-54 flex justify-between"
              inputClassName={`outline-0 pin-input required flex-1 w-[22px] ml-[25px] h-[22px] max-w-[22px]  bg-[#DEDEDE] rounded-full text-center first:ml-0`}
              onChangeOTP={handleOnPinChange}
              isReset={!!isResetPin}
              isClearBtnEnable={true}
            />
          </div>
          <div className={`border-line w-[40%] mb-10 bg-[#DEDEDE] rounded-xl h-2 ${errMsg ? "bg-[#EC1B24]" : ""}`}></div>

          <div className={`pin-tip-settings-ctn mr-auto pl-20 mt-36 ${isSmallDevice() ? "pr-10 mb-30" : ""}`}>
            <div className="heading-ctn flex items-center">
              <div className="icon-ctn">
                <Icon name={tipIcn} />
              </div>
              <div className="heading text-gunmetalBlue text-14 font-bold ml-4">{getText("PIN_SETTING_HEADING")}</div>
            </div>
            <div className="points-ctn text-12 text-charcoalBlue mt-10">
              {tipsForSetPin?.map((item: any) => <div className={`point-1 flex items-start ${item !== 1 ? 'mt-5' : ''}`}>
                <div className="icn">
                  <Icon name={dotIcn} />
                </div>
                <div className="decription w-fit pt-[3px]">{getText(`PIN_SETTING_POINT${item}`)}</div>
              </div>)}
            </div>
          </div>
        </div>
      </Modal>
    </>
  )
}

