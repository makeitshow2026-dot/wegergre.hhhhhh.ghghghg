import { eventCategory, QSG_EVENTS } from "../../../data/events";
import { getText } from "../../../helpers/translateHelper";
import { sendGA4Event } from "../../../services/ga4";
import { QSG_TEXT } from "../constants";

interface IQsgFooterCTAProps {
  isShowPrevCta: boolean;
  isFinish: boolean;
  handleNextClick: (e: React.MouseEvent) => void;
  handlePrevClick: (e: React.MouseEvent) => void;
  handleSkipAndFinish: () => void;
}
const QsgFooterCTA = ({ isShowPrevCta, handleNextClick, handleSkipAndFinish, handlePrevClick, isFinish }: IQsgFooterCTAProps) => {

  function handlePreviousClick(e: React.MouseEvent) {
    sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_PREVIOUS_CLICKED });
    handlePrevClick(e);
  }

  function handleNext(e: React.MouseEvent) {
    if (isFinish) {
      sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_FINISH_CLICKED });
      handleSkipAndFinish();
    } else {
      sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_NEXT_CLICKED });
      handleNextClick(e);
    }
  }

  function handleSkipClicked() {
    sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_SKIP_CLICKED });
    handleSkipAndFinish();
  }

  return (
    <div className="qsg-footer-cta-ctn flex justify-between items-center absolute left-0 right-0 bottom-0 p-10 pb-24 z-10">
      {isShowPrevCta && (
        <div className="prev-cta-ctn bg-white w-fit p-8 px-10 rounded-2xl text-12 font-bold" onClick={handlePreviousClick}>
          {getText(QSG_TEXT.PREVIOUS)}
        </div>
      )
      }
      {!isFinish ?
        <div className={`skip-cta-ctn text-white w-fit p-8 text-14 font-bold ${!isShowPrevCta ? "ml-[calc(50%-13px)]" : ""}`} onClick={handleSkipClicked}>
          {getText(QSG_TEXT.SKIP)}
        </div>
        :
        null
      }
      <div className="next-cta-ctn bg-white w-fit p-8 px-24 rounded-2xl text-12 font-bold" onClick={handleNext}>
        {isFinish ? getText(QSG_TEXT.FINISH) : getText(QSG_TEXT.NEXT)}
      </div>
    </div>
  )
};

export default QsgFooterCTA;