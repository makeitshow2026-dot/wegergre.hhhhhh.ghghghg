
import icons from "../../config/icons"
import { OOPS, RETRY } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import Icon from "../Icon";
interface IServicesDownProps {
  errorMsg: string,
  refreshCallback: () => void,
  buttonStyles?: string,
  errorMessageStyles?: string,
  imageStyles?: string
}

const ServicesDown = ({ errorMsg, refreshCallback, buttonStyles, errorMessageStyles, imageStyles }: IServicesDownProps) => {

  const handleRefresh = () => {
    refreshCallback();
  }

  return (
    <div className="flex flex-col items-center pt-20">
      <div className="warning-icn mb-10">
        <Icon className={imageStyles ?? "w-[56px] h-[56px]"} name={icons.exclamationMark} />
      </div>
      <div className="flex flex-col w-full items-center gap-15 text-textColorPrimary ">
        <div className={`font-bold text-24 w-[50%] text-center items-center capitalize'}`} >
          {`${getText(OOPS)} !`}
        </div>
        <div
          className={`${errorMessageStyles ? errorMessageStyles : 'max-w-[220px] text-12'}  text-center items-center`}
        >
          {errorMsg}
        </div>
        <div className={`bg-textColorSecondary rounded-[5px] text-whiteColor py-12 font-bold p-5 ${buttonStyles ?? "w-[50%] text-14 text-center"}`} onClick={handleRefresh} >
          {getText(RETRY)}
        </div>
      </div>
    </div>
  )
}

export default ServicesDown