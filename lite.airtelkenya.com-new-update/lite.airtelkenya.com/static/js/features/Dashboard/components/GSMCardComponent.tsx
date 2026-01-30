import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { RootState } from "../../../Redux";
import { NavigationCtaV2 } from "../../../components/NavigationCtaV2";
import { getText } from "../../../helpers/translateHelper";
import { Card } from "../../../components/Card";
import { GSMBal } from "../../../components/GSMBal";
import { sendGA4Event } from "../../../services/ga4";
import { getIsGuestUser, isSmallDevice } from "../../../utils/commonUtils";
import { checkIsBetaFeatureAvailable } from "../../../helpers/betaHelper";
import { checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";

interface gsmConfigInterface {
  decimalLimit: any;
  event: string;
  footerLabel: string;
  footerRoute: string;
  isEnabled: boolean;
  types: string[];
  betaCode?: string;
}

const GSMCardComponent = () => {

  const gsmBalConfigs = useSelector((state: RootState) => state?.config?.launchConfig?.gsmBalConfigs),
    availableBetaFeatures = useSelector((state: RootState) => state.globalStore.betaFeatures);
  const navigate = useNavigate();
  const smallDevice = isSmallDevice();

  useEffect(() => {
  }, [availableBetaFeatures]);


  const handleCtaClick = (config: gsmConfigInterface) => {
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate(config.footerRoute);
      if (config?.event)
        sendGA4Event({ category: "Dashboard", action: getIsGuestUser() ? `g_${config?.event}` : config.event });

    }
  }


  function getFooter(config: gsmConfigInterface) {
    return (
      <NavigationCtaV2
        text={getText(config?.footerLabel)}
        textStyle={
          `${config?.footerLabel} bg-redBuyButton text-center  rounded-md py-12 w-full text-[19px] font-[800] text-white  xss:text-[16px] xs:text-[18px] xsm:text-[14px] ${config?.isEnabled && checkIsBetaFeatureAvailable(config?.betaCode) ? "" : "opacity-50"}`
        }
        componentStyle={`${config?.isEnabled && checkIsBetaFeatureAvailable(config?.betaCode) ? "" : "pointer-events-none"}`}
        clickHandler={() => handleCtaClick(config)}
      />
    );
  }

  return <>
    {
      gsmBalConfigs ? gsmBalConfigs?.map((bal: gsmConfigInterface) => {
        return (
          <div className="bal-item w-6/12 px-8" key={bal?.types?.[0]}>
            <Card
              key={bal?.types?.[0]}
              cardStyle="w-6/12 gsm-bal-card bg-secondaryBackgroundColor w-fit rounded-[8px]  shadow-[0_0px_15px_#00000027] w-full overflow-hidden "
              childrenStyle={`flex p-15  ${smallDevice ? "px-10" : "px-17"} justify-between`}
              footer={getFooter(bal)}
            >
              {!!bal?.types &&
                bal?.types?.map((label, i) => (
                  <GSMBal
                    key={bal?.types?.[i]}
                    unitStyle={`font-medium ${smallDevice ? "text-14" : "text-16"} text-redColor text-700 xss:text-14`}
                    valueStyle={`font-[800] ${smallDevice ? "text-14" : "text-18"} text-textColorPrimary`}
                    balType={label}
                    textStyle={`font-medium ${smallDevice ? "text-14" : "text-16"} text-textColorPrimary mb-5 xss:text-14 truncate`}
                    decimalLimit={bal?.decimalLimit?.[label]}
                  />
                ))}
            </Card>
          </div>
        );
      }) : null

    }
  </>
}
export default GSMCardComponent;