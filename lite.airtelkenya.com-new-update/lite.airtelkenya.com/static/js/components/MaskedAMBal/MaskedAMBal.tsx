import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { useState } from "react";
import icons from "../../config/icons";
import { getText } from "../../helpers/translateHelper";
import { BETA_FEATURES, CHANGE_PIN, HIDE, LAST_UPDATED_TEXT, PAYMENT, VIEW, YOUR_AM_BAL, headings } from "../../data/constants";
import { AMPinModal } from "../AMPinModal";
import { callCheckAMBalance } from "../../Redux/slices/balanceSlice";
import { getPhoneNumberFromLs, getFormattedAmBal, getIsSetPinEnabled, getIsSetQuestionEnabled, checkAndUpdateOfflinePopupFlag, openDialerWithNumber, isSmallDevice } from "../../utils/commonUtils";
import { sendGA4Event } from "../../services/ga4";
import { setMaskedAmBalance } from "../../Redux/slices/amSlice";
import { SetPinModal } from "../SetPinModal";
import { useLocation, useNavigate } from "react-router-dom";
import { airtelMoney } from "../../routes/routeConstants";
import { pinMgmtEvents, securityQuestionEvents } from "../../data/events";
import { isPinset, isQuestionSet, isResetPin, getParsedDate } from "../../helpers/commonHelpers";
import { setSecurityPin } from "../../Redux/slices/amSlice";
import { callAmUserProfile } from "../../helpers/userInfoHelper";
import { ChangePinModal } from "../ChangePinModal";
import { checkIsBetaFeatureAvailable } from "../../helpers/betaHelper";
import { webEngageSetUserAttribute } from "../../services/webEngage";
import { LITE_AM_BALANCE } from "../../data/webEngageConstants";
import { minAMBalanceEventHelper } from "../../helpers/eventHelper";
import Icon from "../Icon";

/**
 * Component for am balance.
 * Contains logic for masking and unmasking
 * @returns 
 */
export const MaskedAMBal = ({ mask, iconClass, maskStyle, currencyStyle, balanceStyle, customHeading, selectedCurrency, from }: MaskedAMBalProp) => {
  const [showPinPopup, setPinPopup] = useState<boolean>(false),
    [showNewPinPopup, setNewShowPinPopup] = useState<boolean>(false),
    [changePinFlag, setChangePinFlag] = useState<boolean>(false),
    currencyNames = useSelector((state: RootState) => state.config?.basicConfig?.currency);

  const currency = selectedCurrency ? currencyNames.filter((item) => item === selectedCurrency) : currencyNames,
    isAmMasked = useSelector((state: RootState) => state.amStore.isAmMasked),
    amTimeStamp = useSelector((state: RootState) => state.amStore.amUnmaskedTimeStamp),
    isTempPinEnabled = useSelector((state: RootState) => state.config?.launchConfig?.isTempPinEnabledInOPCO),
    ussdAMCode = useSelector((state: RootState) => state.config?.launchConfig?.ussd_am_code);

  let amBalance: any = useSelector((state: RootState) => state?.balance?.balance?.amBal);

  const isPaymentPage = from === PAYMENT;

  const dispatch = useDispatch(),
    locData = useLocation(),
    navigate = useNavigate();

  function handleViewClick() {
    if (isAmMasked) {
      togglePinPopup();
      sendGA4Event({ category: "balance", action: "click_view_am_balance" });
    }
    else {
      dispatch(setMaskedAmBalance(true));
      sendGA4Event({ category: "balance", action: "hide_am_balance" });
    }
  }

  function fetchBalance(pin: string = "") {
    let msisdn = getPhoneNumberFromLs();
    sendGA4Event({ category: "balance", action: `am_pin_submit` });
    setPinPopup(false);
    dispatch(
      callCheckAMBalance({
        data: { msisdn, pin },
        callback: (response: any) => {
          setPinPopup(false);
          dispatch(setMaskedAmBalance(false))
          webEngageSetUserAttribute(LITE_AM_BALANCE, +response?.result?.data?.[0]?.balance)
          minAMBalanceEventHelper(response?.result?.data?.[0]?.balance);
        },
      })
    );
    sendGA4Event({ category: "balance", action: `am_pin_verify_success` });
  }


  function togglePinPopup() {
    setPinPopup(!showPinPopup);
  }

  function toggleNewPinPopup() {
    setNewShowPinPopup(!showNewPinPopup);
  }

  function handlePinCtaClick() {
    if (!isPinset()) {
      toggleNewPinPopup();
      const event = pinMgmtEvents[(locData?.state?.from || "") as keyof typeof pinMgmtEvents];
      sendGA4Event({ category: "set_pin", action: event });
    }
    else {
      const event = securityQuestionEvents[(locData?.state?.from || "") as keyof typeof securityQuestionEvents];
      navigate(airtelMoney.SET_QUESTION);
      sendGA4Event({ category: "set_question", action: event });
    }
  }

  function handlePinSubmit(pin: string, callBack: (msg: string) => void) {
    let payload = {
      data: {
        "msisdn": getPhoneNumberFromLs(),
        "newPin": pin,
        "confirmNewPin": pin
      },
      callback: function (response: any = {}) {
        if (response.statusCode == 200) {
          if (!isQuestionSet()) {
            redirectTo();
          } else {
            callAmUserProfile();
          }
          toggleNewPinPopup();
          toggleCHangePinFlag();
          sendGA4Event({ category: "set_pin", action: "setpin_success" });
        }
        else {
          callBack(response?.message ?? '')
          sendGA4Event({ category: "set_pin", action: "setpin_fail" });
        }
      }
    }
    dispatch(setSecurityPin(payload));
  }

  function redirectTo() {
    navigate(airtelMoney.SET_QUESTION, { state: { heading: getText(headings.SET_PIN_SUCCESS_HEADING), subHeading: getText(headings.SET_PIN_SUCCESS_DESCRIPTION) } });
    sendGA4Event({ category: "set_question", action: "setsecurityqn_postampin_clicked" });
  }

  function handleResetClick() {
    sendGA4Event({ category: "reset_pin", action: "resetpin_homescr_clicked" });
    if (isTempPinEnabled) {
      toggleCHangePinFlag()
      sendGA4Event({ category: "reset_pin", action: "resetpin_temppininputscr_viewed" });
    } else {
      toggleNewPinPopup();
    }
  }

  function toggleCHangePinFlag() {
    setChangePinFlag(!changePinFlag)
  }

  function getDescriptionText() {
    let translationKey = headings.AM_BARRED_OTHER_TEXT;
    if (!isPinset()) {
      translationKey = getIsSetPinEnabled() ? headings.SET_PIN_DESCRIPTION : headings.ACCOUNT_REGISTRATION_PENDING_MSG;
    } else if (isResetPin() && checkIsBetaFeatureAvailable(BETA_FEATURES.RESET_PIN)) {
      if (isTempPinEnabled && checkIsBetaFeatureAvailable(BETA_FEATURES.CHANGE_PIN)) {
        translationKey = headings.RESET_TEMP_PIN_DESCRIPTION;
      } else {
        translationKey = headings.RESET_PIN_DESCRIPTION;
      }
    } else if (!isQuestionSet()) {
      translationKey = getIsSetQuestionEnabled() ? headings.SET_QUESTION_DESCRIPTION : headings.ACCOUNT_REGISTRATION_PENDING_MSG;
    }
    return getText(translationKey);
  }

  function getButtonText() {
    if (getIsSetPinEnabled() && !isPinset()) {
      return getText(headings.SET_PIN)
    } else if (isResetPin() && checkIsBetaFeatureAvailable(BETA_FEATURES.RESET_PIN)) {
      if (isTempPinEnabled && checkIsBetaFeatureAvailable(BETA_FEATURES.CHANGE_PIN)) {
        return getText(CHANGE_PIN)
      } else {
        return getText(headings.SET_PIN)
      }
    } else if (getIsSetQuestionEnabled() && !isQuestionSet()) {
      return getText(headings.SET_QUESTION)
    }
    return (
      <button tabIndex={0} className="call-cc-cta bg-[#C51E37] w-full rounded-[5px] text-white py-12 text-center" onClick={() => openDialerWithNumber(`tel:${ussdAMCode}`, "_self")}>
        {getText(headings.CALL_CC)}
      </button>
    )
  }

  function isMaskedBalShow() {
    return isPinset() && isQuestionSet() && !isResetPin()
  }

  function handleClick() {
    if (checkAndUpdateOfflinePopupFlag()) {
      if ((!isPinset() || (!isQuestionSet() && !isResetPin()))) {
        handlePinCtaClick();
      } else {
        handleResetClick();
      }
    }
  }

  function handleSuccess() {
    callAmUserProfile();
    toggleCHangePinFlag();
    handleEvents(headings.CHANGE_PIN_SUCCESS)
  }

  const handleEvents = (type: string) => {
    switch (type) {
      case headings.FIRST_TIME_ENTER_PIN:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_pin_input_done' });
        break;
      case headings.PIN_MISSMATCH_ERROR:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_confirm_fail' })
        break;
      case headings.PIN_PATTERN_MISMATCH:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_pin_input_invalid' });
        break;
      case headings.PIN_INPUT_VALID:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_pin_input_valid' });
        break;
      case headings.CONFIRM_PIN_INPUT_DONE:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_confirmpin_input_done' });
        break;
      case headings.CHANGE_PIN_SUCCESS:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_success' })
        break;
      case headings.CHANGE_PIN_FAILED:
        sendGA4Event({ category: 'reset_pin', action: 'resetpin_fail' });
        break;
      default: break;
    }
  }

  return (
    <>
      <div className="am-bal-main-ctn flex items-center w-[100%]">
        <span className={iconClass}>
          <Icon name={icons.amWallet} />
        </span>
        {isMaskedBalShow() ?
          <div className={`am-balance-ctn w-[100%] ${isSmallDevice() ? "ml-6" : "ml-12"}`}>
            <div className="bal-hide-cta-ctn flex items-center justify-between">
              <div className="flex-column">
                {currency && currency?.map((item, index) => {
                  return <div id="am-balance-count" className={`balance-ctn flex items-center ${index !== currency.length - 1 && 'my-6 border-b border-[#E6E6E6]'}`} key={`balanace_${item}`}>
                    <span id="am-currency" className="currency text-[#CA1A2E] text-17 font-medium">
                      {item}
                    </span>
                    <span id="am-balance" className={`balance text-raisinBlack ${isSmallDevice() ? "text-16" : "text-28"} font-[800] pl-6`}>
                      {isAmMasked ?
                        "XXXXXXX"
                        :
                        <>
                          {getFormattedAmBal(amBalance?.[item]?.total ?? 0, item)}
                        </>
                      }
                    </span>
                  </div>
                })}
              </div>
              <div className={`mask-unmask-cta`} onClick={handleViewClick}>
                <button tabIndex={0} className={`text-skyBlueColor font-medium ${isPaymentPage ? "text-12" : "text-14"} underline`}>
                  {isAmMasked ? getText(VIEW) : getText(HIDE)}
                </button>
              </div>
            </div>
            <div className="am-bal-heading text-raisinBlack font-medium pr-20 text-14">{customHeading || getText(YOUR_AM_BAL)}</div>
            {amTimeStamp && !isAmMasked ?
              <div id="am-last-update-stamp" className="last-updated-text text-12 font-light text-p text-textColorPrimary">{getText(LAST_UPDATED_TEXT, getParsedDate(amTimeStamp))}</div>
              :
              ""
            }
            {showPinPopup ?
              <AMPinModal handlePinSubmit={fetchBalance} closeModal={togglePinPopup} selectedCurrency={selectedCurrency} />
              :
              null

            }
          </div>
          :

          <div className="am-pin-not-set-ctn ml-10 mr-10 text-textColorPrimary">
            <span id="set-reset-pin-sq-msg" className="description-text font-medium text-15">
              {getDescriptionText()}
            </span>
          </div>
        }
      </div>
      {!(isMaskedBalShow()) ? <div id="set-reset-pin-sq-btn" className="pin-cta text-14 font-bold text-white bg-[#C51E37] rounded-[5px] py-13 text-center mt-16"
        onClick={handleClick}
      >
        {getButtonText()}
      </div> : null}
      {/* {!isPinset() || (!isQuestionSet() && !isResetPin()) ?
        <div className="pin-cta text-14 font-bold text-white bg-[#C51E37] rounded-[5px] py-13 text-center mt-16" onClick={handlePinCtaClick}>
          {
            getText(!isPinset() ? headings.SET_PIN : headings.SET_QUESTION)
          }
        </div>
        :
        null
      }

      {isPinset() && isResetPin() ?
        <div className="pin-cta text-14 font-bold text-white bg-[#C51E37] rounded-[5px] py-13 text-center mt-16" onClick={handleResetClick}>
          {
            getText(isTempPinEnabled ? headings.SET_PIN : CHANGE_PIN)
          }
        </div>
        :
        null
      } */}

      {showNewPinPopup ?
        <SetPinModal closeModal={toggleNewPinPopup} handlePinSubmit={handlePinSubmit} />
        :
        null
      }

      {changePinFlag ?
        <ChangePinModal heading={getText(headings.RECIEVED_TEMP_PIN_TEXT)} successCallback={handleSuccess} handleGaEvents={handleEvents} handleClose={toggleCHangePinFlag} />
        :
        null
      }
    </>
  )
}

export interface MaskedAMBalProp {
  mask: string,
  maskStyle: string,
  currencyStyle: string,
  balanceStyle: string,
  customHeading?: string;
  iconClass: string;
  selectedCurrency?: string;
  from?: string;
}
