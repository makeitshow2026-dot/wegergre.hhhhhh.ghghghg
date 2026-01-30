import { getText } from "../../../helpers/translateHelper";
import { QSG_TEXT } from "../constants";

const WelcomeQsg = () => {
  return (
    <div className="welcome-qsg text-white text-center">
      <div className="text-[25px] font-bold mt-[146px]">{getText(QSG_TEXT.WELCOME_QSG_HEADING)}</div>
      <div className="text-[16px] mt-22 px-[15%]">
        {getText(QSG_TEXT.WELCOME_QSG_DESC)}
      </div>
    </div>
  )
}

export default WelcomeQsg;