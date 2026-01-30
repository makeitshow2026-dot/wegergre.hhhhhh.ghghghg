import { useNavigate } from "react-router-dom";

import { sendGA4Event } from "../../../services/ga4";

import { sendGAEventsForGuestLogin } from "../../../helpers/dashboardHelpers";
import { getText } from "../../../helpers/translateHelper";

import { getDarkThemeColorForIcn, getIsGuestUser, checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";

import { balanceRoute } from "../../../routes/routeConstants";
import { VIEW_ALL_BAL } from "../../../data/constants";
import Icon from "../../../components/Icon";

const ViewAllBalance = () => {
  const darkModeColor = getDarkThemeColorForIcn();
  const navigate = useNavigate();
  const gotoBalance = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      if (!getIsGuestUser()) {
        navigate(balanceRoute.BALANCE);
        sendGA4Event({ category: "Dashboard", action: "viewbalances_homescr_clicked" });
      } else {
        navigate('/')
        sendGAEventsForGuestLogin(VIEW_ALL_BAL);
      }
    }
  }

  return (
    <button
      tabIndex={0}
      className="view-all-balance-cta flex justify-center py-24 w-full"
      onClick={gotoBalance}
    >
      <span className="text-raspberryRed text-[19px]  font-medium pr-10">
        {getText(VIEW_ALL_BAL)}
      </span>
      <div className="self-center">
        <Icon name="frwd" />
      </div>
    </button>
  )
}

export default ViewAllBalance;