import { ACCEPTED, ADD_TO_HOME, ADD_TO_HOMEV2, DISMISSED, V1 } from "../../data/constants";
import { storeAthsEvent } from "../../helpers/commonHelpers";
import { sendGA4Event } from "../../services/ga4";
import { checkIos, getIsGuestUser } from "../../utils/commonUtils";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import { callGetIncentive } from "../../Redux/slices/homeSlice";
import { ic_add, ic_cancel, ios_guide, v2_ic_add } from "../../config/icons";
import Icon from "../Icon";


export function AddToHomeScreen({ }: AddToHomeScreenProp) {
  const dispatch = useDispatch();
  const event = useSelector((state: RootState) => state?.globalStore?.athsEvent) || {};
  const version = useSelector((state: RootState) => state?.config?.launchConfig?.version);

  const [isOpen, setOpen] = useState<boolean>(false);

  const dispatchGetIncentive = () => {
    !getIsGuestUser() && dispatch(callGetIncentive({ data: {}, hideLoader: true }));
  }

  const handleAddToHomeScreen = () => {
    sendGA4Event({ category: "home", action: `savephone_clicked` });
    if (!checkIos()) {
      try {
        if (event.prompt) event.prompt();
        event.userChoice?.then((choiceResult: any) => {
          if (choiceResult.outcome === ACCEPTED) {
            dispatchGetIncentive()
            storeAthsEvent({});
            sendGA4Event({ category: "home", action: `savephone_successful` });
          } else if (choiceResult.outcome === DISMISSED) {
            sendGA4Event({ category: "home", action: `savephone_failed_canceled` });
          }
        });
        // storeAthsEvent({});
      } catch (e) {

        console.log("athsPopUp , expection : " + e);
        sendGA4Event({ category: "home", action: `savephone_failed` });
      }
    } else {
      dispatchGetIncentive()
      setOpen(true);
    }
  };

  function renderIosAthsScreen() {
    return (
      <div className="ios-guide-ctn absolute z-10 top-0 bottom-0 left-0 right-0 ">
        <div className="absolute right-20 top-20" onClick={() => setOpen(false)}>
          <Icon className="" name={ic_cancel} />
        </div>
        <div className="main-img">
          <img className="h-[100vh] w-[100vw]" src={ios_guide} alt="" />
        </div>
      </div>
    )
  }

  //TODO add icon
  return (
    <>
      {!!event?.platforms?.length || !!checkIos() ? (
        <div className={`${version == V1 ? 'add-to-home-screen mt-auto fixed bottom-24 left-20 right-20' : 'add-to-home-screen  fixed bottom-18  right-20'}`}>
          <button
            // className="bg-redSubmitButton border rounded-md py-18 w-full text-16 font-bold text-white"
            className={`${version == V1 ? 'bg-redSubmitButton border rounded-md py-18 w-full text-16 font-bold text-white' : 'bg-primaryGreen border rounded-xl py-10 px-20 w-full text-15 font-bold text-white'}`}
            id="add-to-homescreen"
            onClick={() => handleAddToHomeScreen()}
          >
            <div className="justify-center flex items-center">
              <div className="icn">
                <img src={`${version == V1 ? ic_add : v2_ic_add}`} alt="add_icn" />
              </div>{" "}
              <span className="ml-6"> {version == V1 ? getText(ADD_TO_HOME) : getText(ADD_TO_HOMEV2)} </span>
            </div>
          </button>
        </div>
      ) : null}
      {isOpen ?
        renderIosAthsScreen()
        :
        null
      }
    </>
  );
}

interface AddToHomeScreenProp {
  version?: string
}
