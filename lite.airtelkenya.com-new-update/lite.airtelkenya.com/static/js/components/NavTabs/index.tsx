import "./style.scss";
import { getText } from "../../helpers/translateHelper";
import icons from "../../config/icons";
import { sendGA4Event } from "../../services/ga4";
import { getIsGuestUser, isSmallDevice } from "../../utils/commonUtils";
import { HEADING, SUB_HEADING, DEFAULT_ACTIVE_NAV_CLASS } from "../../data/constants";

interface Props {
  data?: INavTabData[];
  setIdx?: any;
  init?: number
  navStyle?: string;
  headingStyle?: string;
  subHeadingStyle?: string;
  currScrren?: any;
  setCurrentScreen?: any;
  activeClass?: {
    navOptionClass?: string;
    selectedHeadingClass?: string;
    subHeadingClass?: string;
  }
}
export interface INavTabData {
  heading?: string;
  icon?: string;
  subheading?: string;
  sub_subheading?: string;
  event?: string;
  guestEvent?: string;
}

const NavTabs = ({ data, init, navStyle, headingStyle, subHeadingStyle, currScrren, setCurrentScreen, setIdx, activeClass }: Props) => {

  function getActiveCss(item: INavTabData, data: any, type: string = "") {
    const { navOptionClass = "", selectedHeadingClass = "", subHeadingClass = "" } = activeClass || DEFAULT_ACTIVE_NAV_CLASS;
    if (data?.length !== 1) {
      if ((item?.heading && item.heading === currScrren?.heading) || (item?.icon && item.icon === currScrren?.icon)) {
        switch (type) {
          case HEADING:
            return selectedHeadingClass;
          case SUB_HEADING:
            return subHeadingClass;
          default:
            return `active-option ${navOptionClass}`
        }
      }
    }
    return "";
  }

  function getSingleClass(data: any) {
    if (data?.length === 1) {
      return "single-item";
    }
    return "";
  }

  const handleOnClick = (item: INavTabData, index: any) => {
    if (getIsGuestUser()) {
      if (item?.guestEvent) {
        sendGA4Event({ category: "nav-tab", action: item.guestEvent });
      }
    } else if (item?.event) {
      sendGA4Event({ category: "nav-tab", action: item.event });
    }
    setCurrentScreen(item);
    !!setIdx && setIdx(index);
  }

  return (
    <div className={`nav-section flex  justify-between overflow-x-scroll ${getSingleClass(data)}`}>
      {!!data && data.map((item: INavTabData, index: any) => {
        const { heading, icon, subheading, sub_subheading }: INavTabData = item
        return (
          <div key={index} tabIndex={0} className={`nav-item ${navStyle} ${getActiveCss(item, data)} ${isSmallDevice() ? "!px-5 items-center !min-w-[90px]" : ""} `}
            onClick={() => handleOnClick(item, index)}>
            {!!heading && <div className={`${headingStyle} ${getActiveCss(item, data, HEADING)} ${isSmallDevice() ? "!text-14" : ""}`}>
              {getText(heading)}
            </div>}
            {subheading && <div className={`${subHeadingStyle} ${getActiveCss(item, data, SUB_HEADING)}`}>
              {subheading} <br /> {subheading && <span className={`text-14 font-bold`}>{sub_subheading}</span>}
            </div>}
            {data.length > 1 && !!icon && <img className="icon  w-[85px]" src={icons[icon as keyof typeof icons]} alt="" />}
          </div>
        )
      })}
    </div>
  )
}

export default NavTabs;