import { useEffect } from "react";
import { callFetchTranslations } from "../../../Redux/slices/translationSlice";
import { ToastNotifySuccess } from "../../../components/ToastNotify";
import { sendGA4Event } from "../../../services/ga4";
import { updateUserConfig } from "../../../helpers/userInfoHelper";
import { getText } from "../../../helpers/translateHelper";
import { checkAndUpdateOfflinePopupFlag, getOpcoDefaultLang, isSmallDevice } from "../../../utils/commonUtils";
import { getLangLabel } from "../../../utils/commonUtils";
import icons from "../../../config/icons";
import { useDispatch } from "react-redux";
import { headings } from "../../../data/constants";
import Icon from "../../../components/Icon";

const LangaugeChangeHeader = () => {
  const dispatch = useDispatch()
  useEffect(() => {
    sendGA4Event({ category: "language", action: "language_widget_displayed" });
  }, []);

  function successCallback() {
    dispatch(callFetchTranslations({
      successCallback: () => {
        ToastNotifySuccess(getText(headings.LANGUAGE_PREFERENCE_SAVED));
      },
      errorCallback: () => { }
    }))
  }

  const changeLang = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      const language = getOpcoDefaultLang()
      updateUserConfig({ userLanguage: language }, successCallback);
      sendGA4Event({ category: "language", action: `language_change_clicked_to_${language}` });
      sendGA4Event({ category: "language", action: "language_change_clicked" });
    }
  }

  return <>
    <div className="flex justify-between bg-[#C51E37] rounded-[10px] text-[#fff] text-14 py-8 mb-15">
      <Icon name={icons.languageWhite} className={`pl-15 ${isSmallDevice() ? "mr-10" : "sass"}`} width={31} />
      <span>{getText("CHANGE_LANG_TEXT", getText(getLangLabel(getOpcoDefaultLang())))}</span>
      <div className="pr-15 underline font-bold" onClick={changeLang}>{getText("CHANGE_CAPS")}</div>
    </div>
  </>
}

export default LangaugeChangeHeader;