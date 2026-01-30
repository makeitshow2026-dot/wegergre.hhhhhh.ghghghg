import { getIsGuestUser, isDarkModeEnabled, isSmallDevice } from "../../utils/commonUtils";
import Icon from "../Icon";

export const HBurger = (prop: HBurgerProp) => {
  return (
    <div id="hamburger-menu-cta" className={`h-burger ${isSmallDevice() ? "pr-10" : "pr-20"} min-w-[18px] ${getIsGuestUser() ? "mt-10" : ""}`} onClick={() => prop.clickHandler(true)}>
      <Icon name={isDarkModeEnabled() ? "ic_humburger_white" : "ic_humburger"} className="min-w-[18px]" />
    </div>
  )
}

interface HBurgerProp {
  clickHandler: (...args: any[]) => void;
  icnColor?: string
}