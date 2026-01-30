import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import { isPinset, isQuestionSet, isResetPinEnable, isAMBarred, isPayXEnabled } from "../../helpers/commonHelpers";
import { BETA_FEATURES, PIN_INVALID, UNLOCK_PIN, headings } from "../../data/constants";
import { useNavigate } from "react-router-dom";
import { airtelMoney } from "../../routes/routeConstants";
import { checkIsBetaFeatureAvailable } from "../../helpers/betaHelper";
import { sendGA4Event } from "../../services/ga4";
import { checkAndUpdateOfflinePopupFlag, openDialerWithNumber } from "../../utils/commonUtils";
import Icon from "../Icon";

export const UserBarred = ({ showErrPopup }: any) => {
  const amProfile: any = useSelector((state: RootState) => state.home.amProfile) || {},
    basicConfig = useSelector((state: RootState) => state.config.basicConfig),
    enableUnlockPin = useSelector((state: RootState) => state.config?.launchConfig?.enableUnlockPin),
    navigate = useNavigate();

  const amAccountActive = useSelector((state: RootState) =>
    state.home.amProfile?.accountStatus?.isActive === false
      ? state.home.amProfile?.accountStatus?.isActive
      : true
  ),
    amBarredDetails = useSelector((state: RootState) => state?.home?.amProfile?.barredDetails);

  const isInvalidPinBlocked = () => {
    let unlockAccountFlag = amProfile?.blockedByInvalidPin && enableUnlockPin && checkIsBetaFeatureAvailable(BETA_FEATURES.UNLOCK_PIN);
    const usrBarred = isAMBarred();
    if (isPayXEnabled()) unlockAccountFlag = usrBarred ? false : unlockAccountFlag
    else unlockAccountFlag = usrBarred && (amBarredDetails?.reason === PIN_INVALID) && unlockAccountFlag

    return unlockAccountFlag;
  }

  const handleUnlock = () => {
    if (!checkAndUpdateOfflinePopupFlag()) return;
    (!isQuestionSet() && !amProfile?.isLowBalanceUser) ? showErrPopup() : navigate(airtelMoney.FORGOT_PIN, { state: { from: UNLOCK_PIN } });
    const actionName = `unlockpin_${amProfile?.isLowBalanceUser ? 'lowval' : 'highval'}_homescr_unlock_clicked`
    sendGA4Event({ category: 'unlockPin', action: actionName });
  }

  const getBarredText = () => {
    let text = headings.AM_BARRED_OTHER_TEXT;
    if (isInvalidPinBlocked()) text = headings.AM_BARRED_TEXT
    else if (amProfile?.userBarred) text = headings.AM_BARRED_OTHER_TEXT
    else if (!isPinset() || isResetPinEnable()) text = headings.USER_BARRED_PIN_FALSE
    return text;
  }

  return (
    <div className="am-wallet-barred flex flex-col">
      <div
        className={`main-ctn flex ${!amAccountActive ? "items-center" : ""
          }`}
      >
        <div className="logo-ctn relative top-[-3px] rounded-[50%] h-40 p-12 bg-[#eeeef5] flex justify-center items-center">
          <Icon
            className="w-18"
            name={"locked"}
          />
        </div>
        <div id="am-user-barred-heading"
          className={`main-heading ml-10 text-16 text-melanzaneColor w-[90%] font-medium ${!amAccountActive ? "mb-5" : ""
            }`}
        >
          {amAccountActive
            ? getText(getBarredText())
            : getText(headings.NO_AM_WALLET_TEXT)
          }
        </div>
      </div>
      {amAccountActive ? (
        <div className="cta-ctn flex justify-between mt-16 text-15 font-[800] text-[#3482F5]">
          {isInvalidPinBlocked() ?
            <div id="unlock-acc-btn"className="unlock-acc-cta bg-[#C51E37] w-full rounded-[5px] text-white py-12 text-center" onClick={handleUnlock}>
              {getText(headings.UNLOCK_ACCOUNT)}
            </div> :
            <button id="user-barred-customer-care-btn" tabIndex={0} className="call-cc-cta bg-[#C51E37] w-full rounded-[5px] text-white py-12 text-center" onClick={() => openDialerWithNumber(`tel:${basicConfig.ussdAMCode}`, "_self")}>
              {getText(headings.CALL_CC)}
            </button>
          }
        </div>
      ) : null}
    </div>
  )
}
