import { LOAN_EVENTS } from "../data/eventActions";
import { eventCategory } from "../data/events";
import { sendGA4Event } from "../services/ga4";

export const sendLoanEvent = (eventKey: string, extraInfo: string = '') => {
  const opco = process.env?.REACT_APP_OPCO ?? ''
  let actionKey = undefined;
  if (opco in LOAN_EVENTS) {
    const opcoEvents = LOAN_EVENTS[opco as keyof typeof LOAN_EVENTS];
    actionKey = opcoEvents[eventKey as keyof typeof opcoEvents];
  }
  actionKey && sendGA4Event({ category: eventCategory.AIRTIME_LOAN, action: extraInfo !== '' ? `${actionKey}_${extraInfo}` : actionKey })
}
