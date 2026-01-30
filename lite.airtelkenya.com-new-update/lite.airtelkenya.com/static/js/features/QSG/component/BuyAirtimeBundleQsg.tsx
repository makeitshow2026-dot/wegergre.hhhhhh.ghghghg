import { Card } from "../../../components/Card";
import icons from "../../../config/icons";
import { AIRTIME_CAPS, DATA, VIEW_ALL_BAL, VOICE } from "../../../data/constants";
import { getText } from "../../../helpers/translateHelper";
import { QSG_TEXT } from "../constants";
import { headings } from "../../../data/constants"

const BuyAirtimeBundleQsg = () => {

  function getFooter(type: string = "") {
    return (
      <div className="footer">
        <div className="bg-redBuyButton text-center  rounded-md py-12 w-full text-[19px] font-[800] text-white  xss:text-[16px] xs:text-[18px] xsm:text-[14px]">{type}</div>
      </div>
    );
  }

  return (
    <div className="buy-airtime-bundle-qsg text-white">
      <div className="main-heading mt-[80px]">
        <div className="text-[25px] font-bold text-center px-30 break-words">{getText(QSG_TEXT.BUY_AIRTIME_BUNDLE_QSG_HEADING)}</div>
      </div>
      <div className="sub-heading text-18 text-center px-24 mt-14">
        {getText(QSG_TEXT.BUY_AIRTIME_BUNDLE_QSG_DESC)}
      </div>
      <div className="sub-heading text-18 text-center px-24 mt-4">
        {getText(QSG_TEXT.BUY_AIRTIME_BUNDLE_QSG_DESC_2)}
      </div>
      <div className="ui-ctn flex mt-30 mx-20 flex-col">
        <div className="airtime-bundle-ctn flex justify-between w-full ">
          <Card
            key={"AIRTIME"}
            cardStyle="w-6/12 gsm-bal-card bg-[#fff] rounded-[8px]  shadow-[0_0px_15px_#00000027] overflow-hidden"
            childrenStyle="flex p-15  px-17 justify-between "
            footer={getFooter(getText(headings.BUY_AIRTIME))}
          >
            <div className="airtime-ctn text-[#000000] font-medium">
              <div className="heading text-16 xss:text-14">
                {getText(AIRTIME_CAPS)}
              </div>
              <div className="amount text-18 xss:text-16 mt-5">
                5,225.60
              </div>
            </div>
          </Card>
          <Card
            key={"bundle"}
            cardStyle="w-6/12 gsm-bal-card bg-[#fff] rounded-[8px]  shadow-[0_0px_15px_#00000027] overflow-hidden ml-20"
            childrenStyle="flex p-15  px-17 justify-between "
            footer={getFooter(getText(headings.BUY_BUNDLES))}
          >
            <div className="bundle-ctn text-[#000000] font-medium flex justify-between">
              <div className="voice-ctn">
                <div className="heading text-16 xss:text-14">
                  {getText(VOICE)}
                </div>
                <div className="amount text-18 xss:text-16">
                  4,530
                </div>
                <div className="type text-redBuyButton text-16 xss:text-14">
                  {getText(headings.MINS)}
                </div>
              </div>
              <div className="data-ctn ml-20">
                <div className="heading text-16 xss:text-14">
                  {getText(DATA)}
                </div>
                <div className="amount text-18 xss:text-16">
                  903.10
                </div>
                <div className="type text-redBuyButton text-16 xss:text-14">
                  {getText(headings.MB)}
                </div>
              </div>
            </div>
          </Card>
        </div>
        <div className="view-all-balance-cta flex justify-center py-12 bg-white mt-15 rounded-xl">
          <span className="text-redBuyButton text-[19px]  font-medium pr-10">
            {getText(VIEW_ALL_BAL)}
          </span>
          <img src={icons.forward} alt="forward-icon" />
        </div>
      </div>
    </div>
  );
}

export default BuyAirtimeBundleQsg;