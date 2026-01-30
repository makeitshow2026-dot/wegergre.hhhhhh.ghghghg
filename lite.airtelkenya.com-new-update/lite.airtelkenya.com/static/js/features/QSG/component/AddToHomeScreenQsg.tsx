import { useSelector } from "react-redux";
import { ACCESS_TO_THIS_FREE, ADD_TO_HOMEV2, ADD_TO_HOMEV3, SAVE_APP_TO_PHONE_TEXT } from "../../../data/constants";
import { getText } from "../../../helpers/translateHelper";
import { QSG_TEXT } from "../constants";
import { RootState } from "../../../Redux";

const AddToHomeScreenQsg = () => {
  const enableAddToHomeV3 = useSelector((state: RootState) => state?.config?.launchConfig?.addToHomeConfig?.enableAddToHomeV3);
  return (
    <div className="AddToHomeScreenQsg">
      <div className="flex justify-center relative flex-col">
        <div className={`w-full text-center text-[#fff] py-4 text-14 font-medium px-4 ${enableAddToHomeV3 ? "pb-[8%] bg-[#C51E37]" : "bg-[#2C8BEF]"}`}>
          <div>{getText(ACCESS_TO_THIS_FREE)}</div>
          {!enableAddToHomeV3 ? <span className="font-light">{getText(SAVE_APP_TO_PHONE_TEXT)} <button className="bg-white border rounded h-24 text-12 mx-6 px-4 font-bold text-[#c51e37]" id="add-to-homescreen">{getText(ADD_TO_HOMEV2)}</button></span> : null}
        </div>
        {enableAddToHomeV3 ? <div className=" text-center translate-y-[-50%]"><button className="bg-[#2ea40f] rounded text-16 mx-6 px-[25px] pt-4 font-bold text-white" id="add-to-homescreen">{getText(ADD_TO_HOMEV3)}</button></div> : null}
      </div>
      <div className="add-to-home-qsg-text text-white mt-30 text-center">
        <div className="heading-text text-[25px] font-bold">{getText(ADD_TO_HOMEV2)}</div>
        <div className="text-16 mt-14 px-24">{getText(QSG_TEXT.ADD_TO_HOME_QSG_TEXT)}</div>
      </div>
    </div>
  )
}

export default AddToHomeScreenQsg;