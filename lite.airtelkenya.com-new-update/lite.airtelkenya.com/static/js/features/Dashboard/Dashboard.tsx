import { lazy, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { RootState } from "../../Redux";
import {
  LANGUAGE_CAPS,
  BETA_FEATURES,
  AM_TRANSACTION_HISTORY_BETA_CODE,
  BALANCE_REFRESH_BETA_CODE,
  VIEW_BALANCE_BETA_CODE,
  VIEW_OTHER_SERVICES_SECTION_BETA_CODE,
  VIEW_AM_CARD_SECTION_BETA_CODE
} from "../../data/constants";
import AMHistoryWidget from "../AMTransactionHistory/components/AMHistoryWidget/AMHistoryWidget";
import BrowserSuported from "../../components/BrowserSupported";
import { getOpcoDefaultLang, getUserLang, getIsGuestUser, isAppSettingFeatureEnable, showAddToHomePopUp } from "../../utils/commonUtils";
import { isDisplayBestSellerSectionEnbaled } from "../../helpers/dashboardHelpers";
import AMPinErrorPopup from "../../components/AMPinErrorPopup/AMPinErrorPopup";
import { ToastNotifySuccess } from "../../components/ToastNotify";
import { checkIsBetaFeatureAvailable } from "../../helpers/betaHelper";
import ViewAllBalance from "./components/ViewAllBalance";
import BalanceUpdateDetails from "./components/BalanceUpdateDetails";
import GSMCardComponent from "./components/GSMCardComponent";
import AMCardComponent from "./components/AMCardComponent";
import HumburgerHeader from "./components/HumburgerHeader";
import LangaugeChangeHeader from "./components/LangaugeChangeHeader";
import FreeAccessDetailsComponent from "./components/FreeAccessDetailsComponent";
import { AddToHomeScreen } from "../../components/AddToHomeScreen";
import OffersComponent from "./components/OffersComponent";
import LoanConfirmationModal from "../../components/ConfirmationModal/LoanConfirmationModal";
import { AIRTIME_LOAN, HOME_PAGE } from "../../routes/routeConstants";
import { updateUserConfig } from "../../helpers/userInfoHelper";
import { isLoanFeatureEnable, getLoanDetails } from "../../utils/loanDetails";
import { LOAN } from "../../data/loan";

import "./style.scss";
import QSG from "../QSG";
import { showQsg } from "../../helpers/commonHelpers";
import useText from "../../hooks/useText";
import { PIN_MESSAGES } from "../../data/dashboard";

const BuyBundleV2 = lazy(() => import("../BuyBundleV2"));
const OtherServicesComponent = lazy(() => import("./components/OtherServicesComponent"));

export const Dashboard = () => {
  const [showAmErr, setShowAMErr] = useState<boolean>(false),
    [loanConfirmation, setLoanConfirmation] = useState<boolean>(false),
    newLoanUser = useSelector((state: RootState) => state.home?.userInfo?.userConfig?.existingChannelLoanUser),
    loanConsentPoints = useSelector((state: RootState) => state.config?.launchConfig?.loanConfig?.loanConsentPoints),
    langOptions = useSelector((state: RootState) => state.config?.launchConfig?.languageConfig?.supportedLanguages || []),
    availableBetaFeatures = useSelector((state: RootState) => state?.globalStore?.availableBetaFeatures),
    addToHomeV3 = useSelector((state: RootState) => state?.config?.launchConfig?.addToHomeConfig.enableAddToHomeV3),
    event = useSelector((state: RootState) => state?.globalStore?.athsEvent) || {},
    showAMCardSection = useSelector((state: RootState) => state?.config?.launchConfig?.dashboardConfig?.showAMCard),
    showAMTransactionHistorySection = useSelector((state: RootState) => state?.config?.launchConfig?.dashboardConfig?.showAMTransactionHistoryCard),
    { getText } = useText(),
    { PIN_ERROR, FORGOT_PIN_SUCCESS, UNLOCK_PIN_SUCCESS, AM_PIN_SET_SUCCESSFUL, AM_ACCOUNT_UNLOCK } = PIN_MESSAGES,
    locData = useLocation().state || {},
    navigate = useNavigate();
  const isDesktopView = useSelector((state: RootState) => state.globalStore.isDesktopView);

  useEffect(() => {
    const fromState = locData?.from ?? ''
    switch (fromState) {
      case PIN_ERROR:
        toggleAMErrPopup();
        break;
      case FORGOT_PIN_SUCCESS:
        ToastNotifySuccess(getText(AM_PIN_SET_SUCCESSFUL))
        break;
      case UNLOCK_PIN_SUCCESS:
        ToastNotifySuccess(getText(AM_ACCOUNT_UNLOCK))
        break;
      default:
        break;
    }
    PIN_MESSAGES.hasOwnProperty(fromState) && window.history.replaceState({}, '', window.location.href);
  }, []);

  useEffect(() => { }, [event])

  const isGuestUser = getIsGuestUser();

  function toggleAMErrPopup() {
    setShowAMErr(!showAmErr);
  }

  const isLangaugeChangeAllow = () => {
    const getUserDefaultLang = getUserLang();
    return langOptions?.length > 1 && getUserDefaultLang && getUserDefaultLang !== getOpcoDefaultLang() && isAppSettingFeatureEnable(LANGUAGE_CAPS) && checkIsBetaFeatureAvailable(BETA_FEATURES.LANGUAGE)
  }

  const navigateToAirtimeLoan = () => {
    navigate(AIRTIME_LOAN, { state: { from: HOME_PAGE } })
  }

  const handleToggleLoanModal = () => {
    if (!newLoanUser) {
      setLoanConfirmation(!loanConfirmation);
    } else
      navigateToAirtimeLoan();
  }

  const handleConfirmLoanConsent = () => {
    // navigateToAirtimeLoan();
    updateUserConfig({ existingChannelLoanUser: true }, navigateToAirtimeLoan);
  }

  return (
    <>
      <div className="dashboard-component h-[100vh] overflow-y-auto overflow-x-hidden">
        <div className="max-h-[100vh] ">
          <FreeAccessDetailsComponent />
          <div className={`dashboard-wrap p-15 pt-[10px] ${(addToHomeV3 && !isDesktopView && showAddToHomePopUp(true)) ? "translate-y-[-2%]" : ""}`}>
            {isLangaugeChangeAllow() ? <LangaugeChangeHeader /> : null}
            <div className="dashboard-user-row flex justify-between pb-24 ">
              <HumburgerHeader />
            </div>
            <div className="dashboard-gsm-bal-row flex justify-between  -mx-8">
              <GSMCardComponent />
            </div>
            {checkIsBetaFeatureAvailable(BALANCE_REFRESH_BETA_CODE) ?
              <BalanceUpdateDetails />
              :
              null
            }
            {checkIsBetaFeatureAvailable(VIEW_BALANCE_BETA_CODE) ?
              < ViewAllBalance />
              :
              null
            }
            {isLoanFeatureEnable() ? <OffersComponent handleClick={handleToggleLoanModal} /> : null}
            {isDisplayBestSellerSectionEnbaled() ? <BuyBundleV2 showBestSellerOnly={true} /> : null}
            {checkIsBetaFeatureAvailable(VIEW_OTHER_SERVICES_SECTION_BETA_CODE) ? <OtherServicesComponent /> : null}
            {showAMCardSection && checkIsBetaFeatureAvailable(VIEW_AM_CARD_SECTION_BETA_CODE) ? <AMCardComponent showErrPopup={toggleAMErrPopup} /> : null}
            {showAMTransactionHistorySection && !isGuestUser && checkIsBetaFeatureAvailable(AM_TRANSACTION_HISTORY_BETA_CODE) ? <div tabIndex={0} className="amHistoryWidget mb-20"><AMHistoryWidget /> </div> : null}
            {Object.keys(availableBetaFeatures).length ? (checkIsBetaFeatureAvailable(BETA_FEATURES.ADD_TO_HOME) !== true ? <AddToHomeScreen /> : null) : null}
          </div>
          <div className="browser-list pb-40"> <BrowserSuported isDashboardScreen={true} /></div>
        </div>
      </div>
      {showAmErr ?
        <AMPinErrorPopup handleClose={toggleAMErrPopup} />
        :
        null
      }
      {
        loanConfirmation && <LoanConfirmationModal
          isModalOpen={true}
          closeModal={handleToggleLoanModal}
          heading={LOAN.INITIATE_LOAN_CONFIRMATION_HEADING}
          handleNext={handleConfirmLoanConsent}
          pointsArray={loanConsentPoints}
          render={(item: number) => {
            return <div className="text-ctn">
              {getText(`${LOAN.INITIATE_LOAN_CONFIRMATION_POINT}_${item}`, getLoanDetails()?.totalCreditLimit)}
            </div>
          }}
        />
      }
      {showQsg() ? <QSG /> : null}
    </>
  );
};
