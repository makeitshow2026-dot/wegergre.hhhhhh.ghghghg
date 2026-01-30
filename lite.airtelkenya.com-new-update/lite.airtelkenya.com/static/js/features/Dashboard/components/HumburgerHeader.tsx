import { useNavigate } from "react-router-dom";

import { Card } from "../../../components/Card";
import { User } from "../../../components/User";
import { HBurger } from "../../../components/HBurger";

import { sendGA4Event } from "../../../services/ga4";
import BatterySaverComponent from "./BatterySaverComponent";
import { APP_SETTINGS_ROUTE } from "../../../routes/routeConstants";
import { getIsGuestUser, getDarkThemeColorForIcn, checkAndUpdateOfflinePopupFlag, isDarkModeAllow, isDarkModeEnabled, isSmallDevice } from "../../../utils/commonUtils";
import Icon from "../../../components/Icon";

const HumburgerHeader = () => {
  const navigate = useNavigate();
  const darkModeColor = getDarkThemeColorForIcn();

  const handleHBurgerClick = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate(APP_SETTINGS_ROUTE);
      getIsGuestUser() && sendGA4Event({
        category: "Dashboard",
        action: "hamburger_click",
      });
    }
  }

  return <div className="flex flex-row gap-10 justify-between w-full">
    <Card
      cardStyle={`user-card bg-secondaryBackgroundColor p-10 ${isSmallDevice() ? "px-10" : "px-17"} rounded-[10px]  shadow-[0_0px_15px_#00000027] flex w-full`}
      childrenStyle="flex justify-evenly w-full"
    >
      <div className="items-center flex justify-between w-full">
        <div className="items-center flex justify-between pr-2.5">
          <HBurger
            icnColor={darkModeColor}
            clickHandler={handleHBurgerClick}
          />
          <User />
        </div>
        <Icon name={isDarkModeEnabled() ? "airtel_icn_white" : "airtel-Fav-Icon"} width={32} height={32} />
        {/* <AirtelFavIcon fillColor={darkModeColor} height='32px' width='32px' /> */}
        {/* <FavIcn height={'32px'} width={'32px'} fill="white" className="fill-white" color="white" /> */}
        {/* <div>
          <img width={64} src={airtelHumburgerIcn} alt="airtel-icon" className="max-w-[32px] fill-white" />
        </div> */}
      </div>

    </Card >
    {isDarkModeAllow() ? <BatterySaverComponent /> : null}
  </div >
}

export default HumburgerHeader;