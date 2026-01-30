import { Card } from "../../../components/Card";
import { batterySavingIcnDarkMode, batterySavingIcnLightMode } from "../../../config/icons";
import { getText } from "../../../helpers/translateHelper";
import useDarkMode from "../../../hooks/useDarkMode";
import { BATTERY_SAVER } from "../../../data/constants";
import { checkAndUpdateOfflinePopupFlag } from "../../../utils/commonUtils";
import Icon from "../../../components/Icon";

export const BatterySaverComponent = () => {

  const { isDarkMode, handleDarkMode } = useDarkMode();

  const handleClick = () => {
    if (checkAndUpdateOfflinePopupFlag())
      handleDarkMode(!isDarkMode)
  }

  return <Card
    cardStyle="user-card bg-secondaryBackgroundColor  p-8 rounded-[10px]  shadow-[0_0px_15px_#00000027] flex w-[125px]"
    childrenStyle="flex  flex-row justify-evenly w-full"
  >
    <div className="items-center flex flex-col gap-10 justify-between" onClick={handleClick}>
      <div className="text-[12px] text-midnightExpress break-word" id="battery-saver">
        {getText(BATTERY_SAVER)}
      </div>
      <div>
        <Icon width={42} name={isDarkMode ? batterySavingIcnDarkMode : batterySavingIcnLightMode} />
      </div>{" "}
    </div>
  </Card>
}

export default BatterySaverComponent