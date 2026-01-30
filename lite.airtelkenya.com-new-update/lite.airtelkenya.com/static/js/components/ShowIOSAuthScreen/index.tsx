import { useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { useLocation, useNavigate } from "react-router-dom";
import { handleLogout } from "../../utils/commonUtils";
import { HOME_PAGE, APP_SETTINGS_ROUTE, SUCCESS_V2 } from "../../routes/routeConstants";
import { toggleShowIOSScreenStatus } from "../../helpers/commonHelpers";
import { useEffect } from "react";
import { dispatchGetIncentive } from "../../helpers/addToHomeHelper";
import { ic_cancel, ios_guide } from "../../config/icons";
import Icon from "../Icon";

const RenderIosAthsScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const showIosScreen = useSelector((state: RootState) => state.globalStore.showIOSScreen);

  useEffect(() => {
    showIosScreen && dispatchGetIncentive();
  }, [showIosScreen])

  const handleClose = () => {
    toggleShowIOSScreenStatus();
    if (location.pathname === APP_SETTINGS_ROUTE) {
      handleLogout(navigate)
    } else if (location.pathname === SUCCESS_V2) {
      navigate(HOME_PAGE, { replace: true });
    }
  }

  return (
    <>
      {showIosScreen ? (
        <div className="ios-guide-ctn absolute z-[51] top-0 bottom-0 left-0 right-0 ">
          <div className="absolute right-20 top-20" onClick={handleClose}>
            <Icon className="" name={ic_cancel} />
          </div>
          <div className="main-img">
            <img className="h-[100vh] w-[100vw]" src={ios_guide} alt="iOS Guide" />
          </div>
        </div>
      ) : null}
    </>
  );
};

export default RenderIosAthsScreen;