import { useState } from "react";
import { useDispatch } from "react-redux";
import { changeAmPin } from "../../Redux/slices/amSlice";

import { AMPinModal } from "../../components/AMPinModal";
import { SetPinModal } from "../../components/SetPinModal";
import { getText } from "../../helpers/translateHelper";
import { blurActiveElement, isQuestionSet } from "../../helpers/commonHelpers";
import { headings } from "../../data/constants";
import { getPhoneNumberFromLs } from "../../utils/commonUtils";
import { airtelMoney } from "../../routes/routeConstants";
import { useNavigate } from "react-router-dom";

interface ChangePinModalProps {
    heading?: string;
    successCallback?: () => void;
    handleGaEvents: (type: string) => void;
    handleClose: () => void;
}

export const ChangePinModal = ({ heading, successCallback, handleGaEvents, handleClose }: ChangePinModalProps) => {

    const [popupFlag, setPopupFlag] = useState({ isAmPin: true, isSetPin: false });
    const [currentPin, setCurrentPin] = useState<string>('')
    const loggedInMsisdn = getPhoneNumberFromLs();

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleAMPinSubmit = (pin: string) => {
        setCurrentPin(pin)
        setPopupFlag({ isAmPin: false, isSetPin: true })
    }

    const handleError = () => {
        handleGaEvents(headings.CHANGE_PIN_FAILED);
    }

    const handlePinSubmit = (pin: string, errorCallback: (msg: string) => void) => {
        const payload = {
            data: {
                "msisdn": loggedInMsisdn,
                "currentPin": currentPin,
                "newPin": pin,
                "confirmNewPin": pin
            },
            successCallback: (response: any) => {
                if (response.statusCode === 200) {
                    if (!isQuestionSet()) {
                        navigate(airtelMoney.SET_QUESTION, { state: { heading: getText(headings.CHANGE_PIN_SUCCESS_TEXT), subHeading: '' } });
                    } else if (successCallback) {
                        blurActiveElement();
                        successCallback();
                    }
                } else {
                    errorCallback(response?.message);
                    handleError();
                }
            },
            errorCallback: (response: any) => {
                errorCallback(response?.message);
                handleError();
            }
        }
        dispatch(changeAmPin(payload))
        handleGaEvents(headings.CONFIRM_PIN_INPUT_DONE);
    }


    function handleClosseSetPinmodal() {
        setPopupFlag({ isSetPin: false, isAmPin: true })
    }

    return <>
        {popupFlag?.isAmPin && <AMPinModal handlePinSubmit={handleAMPinSubmit} heading={heading} closeModal={handleClose} />}
        {popupFlag?.isSetPin && <SetPinModal handlePinSubmit={handlePinSubmit} handleGaEvents={handleGaEvents} closeModal={handleClosseSetPinmodal} />}
    </>
}