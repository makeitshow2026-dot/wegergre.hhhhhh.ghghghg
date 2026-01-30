import { backIcn } from "../../config/icons";
import { BACK } from "../../data/constants";
import { getText } from "../../helpers/translateHelper";
import Icon from "../Icon";


interface Props {
  parentFunc: (...args: any[]) => void;
}

const BackButton = ({ parentFunc }: Props) => {


  return (
    <div className="back-btn-ctn bg-white text-darkBlue text-16 py-6 px-12 inline-flex  min-w-[66px] rounded-[46px]  items-center border border-[#e6e6e6]" id="back-button" onClick={parentFunc}>
      <div className="icn">
        <Icon name="back_black" className="min-w-[16px]" />
      </div>
      <div className="text ml-4">
        {getText(BACK)}
      </div>
    </div>
  )
}

export default BackButton;