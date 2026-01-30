import icons from "../../../config/icons";
import { DATE_FORMAT, SEND_MONEY, YOUR_AM_BAL } from "../../../data/constants";
import { getText } from "../../../helpers/translateHelper";
import { amOptions, QSG_STATES, QSG_TEXT } from "../constants";
import { Card } from "../../../components/Card";
import { NavigationCtaV2 } from "../../../components/NavigationCtaV2";
import dayjs from "dayjs";

interface AMOptionsQsgProps { state: string; }

const AMOptionsQsg = ({ state }: AMOptionsQsgProps) => {

  function getHeading(currState: string) {
    switch (currState) {
      case QSG_STATES.SEND_MONEY:
        return getText(QSG_TEXT.SEND_MONEY);
      case QSG_STATES.WITHDRAW_CASH:
        return getText(QSG_TEXT.WITHDRAW_CASH);
      case QSG_STATES.BUY_GOODS:
        return getText(QSG_TEXT.BUY_GOODS);
      case QSG_STATES.PAY_BILL:
        return getText(QSG_TEXT.PAY_BILL);
      default:
        return getText(QSG_TEXT.SEND_MONEY);
    }
  }

  function getDescriptionText(currState: string) {
    switch (currState) {
      case QSG_STATES.SEND_MONEY:
        return getText(QSG_TEXT.SEND_MONEY_QSG_DESC);
      case QSG_STATES.WITHDRAW_CASH:
        return getText(QSG_TEXT.WITHDRAW_CASH_QSG_DESC);
      case QSG_STATES.BUY_GOODS:
        return getText(QSG_TEXT.BUY_GOODS_QSG_DESC);
      case QSG_STATES.PAY_BILL:
        return getText(QSG_TEXT.PAY_BILL_QSG_DESC);
      default:
        return getText(QSG_TEXT.SEND_MONEY_QSG_DESC);
    }
  }

  function renderOptionsUI(currState: string) {
    return (
      <div className="am-options-qsg-ui">
        <div className="am-qsg-ui-ctn bg-white text-black flex p-16 mx-16 mt-30 rounded-lg flex-col">
          <div className="am-card-qsg flex border-b-[1px] w-full pb-16">
            <div className="icn-ctn h-48 min-w-[48px] min-h-[48px] w-48 bg-gray-200 rounded-full flex justify-center items-center">
              <img src={icons.amWallet} alt="am-wallet-icon" />
            </div>
            <div className="amount-ctn flex flex-col ml-16">
              <div className="x-eye-ctn flex font-bold text-18">
                XXXXXXX
                <img className="w-[18px] h-[12px] min-w-[22px] min-h-[22px] ml-10" src={icons.showBal} alt="mask-cta" />
              </div>
              <div className="heading text-14 font-medium">
                {getText(YOUR_AM_BAL)}
              </div>
              <div className="last-updated-text text-12 font-light">
                {getText(QSG_TEXT.LAST_UPDATED, dayjs("2025-01-06T12:06:46+05:30").format(DATE_FORMAT))}
              </div>
            </div>
          </div>
          <div
            className={`grid grid-cols-2  flex-wrap -mx-8 mt-16`}
            key={1}
          >
            {amOptions.map((option: string) => {
              return (
                <div
                  className={`${amOptions.length === 3 ? "amOptions-col-3" : ""} mb-18 px-8`}
                  key={option?.[0]}
                >
                  <NavigationCtaV2
                    key={2}
                    componentStyle={`border border-redBuyButton  h-44 l-44 rounded-xl flex items-center justify-center ${currState === option ? "" : "opacity-50"} `}
                    text={getText(option)}
                    textStyle={"text-redBuyButton  text-center    text-16 font-bold xss:text-14"}
                    clickHandler={() => { }}
                  />{" "}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="am-options-qsg">
      <div className="heading text-white font-bold text-[25px] text-center">
        {getHeading(state)}
      </div>
      <div className="description text-white mt-14 text-center text-18 px-30">
        {getDescriptionText(state)}
      </div>
      {renderOptionsUI(state)}
    </div>
  );
}

export default AMOptionsQsg;