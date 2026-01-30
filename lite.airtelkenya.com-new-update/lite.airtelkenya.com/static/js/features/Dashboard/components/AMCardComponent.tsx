
import React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../../../Redux";

/*Core components imports*/
import { NavigationCtaV2 } from "../../../components/NavigationCtaV2";
import CardLoader from "../../../components/CardLoader";
import { sendGA4Event } from "../../../services/ga4";
import AMHeaderComponent from "./AMHeaderComponent";
import Divider from "../../../components/Divider";
import { Card } from "../../../components/Card";
import { fetchAmProfile } from "../../../helpers/commonHelpers";

/*Helpers imports */
import { isPinset, isQuestionSet, isResetPinEnable, isLockedUser } from "../../../helpers/commonHelpers";
import { getText } from "../../../helpers/translateHelper";

/*Common utils imports*/
import { getIsGuestUser, isAmServiceAvailable, checkAndUpdateOfflinePopupFlag, isSmallDevice } from "../../../utils/commonUtils";
import AMServicesUnavailable from "../../../components/AMServicesUnavailable";
import { checkIsBetaFeatureAvailable } from "../../../helpers/betaHelper";

interface IAMCardProps {
  showErrPopup: () => void
}

const AMCardComponent = ({ showErrPopup }: IAMCardProps) => {

  const amAccountActive = useSelector((state: RootState) => state.home.amProfile?.accountStatus?.isActive === false ? state.home.amProfile?.accountStatus?.isActive : true);
  const amOptions = useSelector((state: RootState) => state?.config?.launchConfig?.amOptions);
  const amBarred = useSelector((state: RootState) => state?.home?.amProfile?.userBarred);
  const amProfile: any = useSelector((state: RootState) => state.home.amProfile);

  const navigate = useNavigate();
  const isGuestUser = getIsGuestUser();
  const enabledAMOptions = amOptions?.filter((option: any) => checkIsBetaFeatureAvailable(option?.[3]))

  const amCardNavCtasClickHandler = (path: string, eventInfo: { category: string; action: string; }) => {
    if (!isGuestUser && checkAndUpdateOfflinePopupFlag()) {
      navigate(path);
      sendGA4Event(eventInfo);
    }
  }

  const renderHeaderComponent = () => {
    if (amProfile.isFetchingAMProfile) {
      return <CardLoader containerStyle="justify-center py-10 px-10 mt-[15px]" />
    } else if (!isAmServiceAvailable()) {
      return <><AMServicesUnavailable refreshCallback={fetchAmProfile} /></>
    } else return <AMHeaderComponent showErrPopup={showErrPopup} />
  }

  return <>
    <Card
      cardStyle="am-balance-card   bg-secondaryBackgroundColor  rounded-[8px]  shadow-[0_0px_10px_#00000027] w-full p-18 pb-0"
      childrenStyle={`grid grid-cols-2  flex-wrap -mx-8 ${isGuestUser && "blur-[1px]"}`}
      header={<>{renderHeaderComponent()}<Divider /></>}
    >
      {enabledAMOptions?.map((option: string[]) => {
        return (
          <div
            className={`amOptions-col-${enabledAMOptions?.length} mb-18 px-8`}
            key={option?.[0]}
          >
            {checkIsBetaFeatureAvailable(option?.[3]) ?
              <>
                <NavigationCtaV2
                  key={option?.[0]}
                  componentStyle={`border border-raspberryRed  h-44 l-44 rounded-xl flex items-center justify-center  ${amBarred || !amAccountActive || !isPinset() || !isQuestionSet() || isResetPinEnable() || isLockedUser() || amProfile?.blockedByInvalidPin || !isAmServiceAvailable() ? "opacity-50 pointer-events-none" : ""
                    }`}
                  text={getText(option?.[0])}
                  textStyle={`${option?.[0]} text-raspberryRed text-center text-16 font-bold xss:text-14 ${isSmallDevice() ? "!text-12" : ""}`}
                  clickHandler={() => amCardNavCtasClickHandler(option?.[1], { category: "dashboard", action: option?.[2] || "" })}
                />{" "}
              </>
              :
              null
            }
          </div>
        )
      })}

    </Card>
  </>
}
export default AMCardComponent;