import { useCallback } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { RootState } from "../../../Redux";
import { sendGA4Event } from "../../../services/ga4";
import useText from "../../../hooks/useText";

import { checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";
import { checkIsBetaFeatureAvailable } from "../../../helpers/betaHelper";
import { OTHER_SERVICES } from "../../../data/constants";

import { NavigationCtaV2 } from "../../../components/NavigationCtaV2";
import { Card } from "../../../components/Card";
import { IOtherServicesOptions } from "../../../config/commonInterfaces";
import { eventCategory } from "../../../data/events";

const OtherServicesComponent = () => {
  const otherServices = useSelector((state: RootState) => state?.config?.launchConfig?.otherServices),
  enabledOtherServices = otherServices?.filter((option: IOtherServicesOptions) => option?.enabled && checkIsBetaFeatureAvailable(option?.betaCode)),
  enabledOtherServicesLength = enabledOtherServices?.length,
  navigate = useNavigate(),
  { getText } = useText();

  const ctaClickHandler = useCallback((option: IOtherServicesOptions) => {
      const {route = "", url = ""} = option || {};
      if (!checkAndUpdateOfflinePopupFlag()) return;
      route ? navigate(route) : url && window.open(url, "_blank");
      sendGA4Event({ category: eventCategory.DASHBOARD, action: option?.event || "" });
    }, []);

    const renderHeaderComponent = () => {
      return <h4 className="text-16 text-textColorSecondary font-[500] my-[10px] pl-2">
        {getText(OTHER_SERVICES)}
      </h4>
    }

  return (
    enabledOtherServicesLength ? <Card cardStyle="other-services-card bg-secondaryBackgroundColor rounded-[8px] shadow-[0_0px_10px_#00000027] w-full p-18 my-22 pb-0"
    childrenStyle={`grid grid-cols-[repeat(auto-fit,50%,1fr))] gap-2 flex-wrap -mx-8`}
    header={<>{renderHeaderComponent()}</>}>
      {enabledOtherServices?.map((option: IOtherServicesOptions) => {
        return (
          <div
            className={`amOptions-col-3 mb-18 px-8`}
            key={option?.name}
          >
            {option?.enabled && checkIsBetaFeatureAvailable(option?.betaCode) ?
              <>
                <NavigationCtaV2
                  componentStyle={`border border-raspberryRed h-44 l-44 rounded-xl flex items-center justify-center`}
                  text={getText(option?.name)}
                  textStyle={"text-raspberryRed text-center text-16 font-bold xss:text-14"}
                  clickHandler={() => ctaClickHandler(option)}
                />{" "}
              </>
              :
              null
            }
          </div>
        )
      })}
    </Card> : null
  );
}
export default OtherServicesComponent;