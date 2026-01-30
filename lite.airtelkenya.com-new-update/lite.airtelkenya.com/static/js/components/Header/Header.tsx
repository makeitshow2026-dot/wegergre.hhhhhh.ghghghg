import { isSmallDevice } from "../../utils/commonUtils"
import Icon from "../Icon"


//variant 2 header component
export const Header = ({ clickHandler, text, icon }: IHeaderProp) => {

  return <button autoFocus={isSmallDevice() ? true : false} tabIndex={1} className="back-btn-ctn bg-primaryRed text-white text-16 py-6 px-12 h-52 inline-flex items-center w-full min-w-[66px]" onClick={clickHandler}>
    <Icon name={icon} width={18} className="mr-10" />
    <p id="main-header-name" className="text-14 text-white font-medium">{text}</p>
  </button>
}

interface IHeaderProp {
  clickHandler: () => void,
  text: string,
  icon: string
}
