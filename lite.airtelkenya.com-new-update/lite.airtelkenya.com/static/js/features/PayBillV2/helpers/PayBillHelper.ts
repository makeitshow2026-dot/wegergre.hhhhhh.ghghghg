import { store } from "../../../Redux";
import { fetchSearchedBillers } from "../../../Redux/slices/payBillSlice";
import { callFetchFavourites } from "../../../Redux/slices/globalSlice";
import { IConfigSliceProps, IFavConfig, TFavourites } from "../../../config/commonInterfaces";
import { getPhoneNumberFromLs } from "../../../utils/commonUtils";
import { GLOBAL } from "../../../data/globals";
import { image_placeholder } from "../../../config/icons";
import { eventCategory } from "../../../data/events";
import { PAYBILL_EVENTS } from "../../../data/eventActions";
import { sendGA4Event } from "../../../services/ga4";
import { sendEvent, SendEvent } from "../../../services/eventService";

export function createFetchFavsPayload(inputFavouritesType: TFavourites, favCategory: IFavConfig["category"], hideLoader: boolean = true) {
  return {
    favouritesType: inputFavouritesType,
    data: {
      msisdn: getPhoneNumberFromLs(),
      category: favCategory
    },
    hideLoader
  };
}

/**
 * Fetch favourites to redux store
 * @param source - latest basicConfig reference
 * @param hideLoader - hide loader?
 **/
export function fetchFavourites(source: IConfigSliceProps["basicConfig"], hideLoader: boolean = true) {
  if (!source)
    return;

  const fetchFavsPayload = createFetchFavsPayload("payBillFav", source?.["payBillFav"]?.category || "", hideLoader);
  store.dispatch(callFetchFavourites(fetchFavsPayload));
}

export const sortFormFields = (data: any = {}) => {
  data.sort((a: any, b: any) => {
    return a.displayOrder - b.displayOrder;
  })
  return data;
}

export const expandStrToObj = (str: string, defaultVal: string = "") => {
  return str.split('.').reduceRight((acc: any, currentVal: any) => {
    return {
      [currentVal]: acc
    }
  }, defaultVal)
}

export const deepMergeObj = (obj1: any, obj2: any) => {
  for (let key in obj2) {
    if (obj2.hasOwnProperty(key)) {
      if (obj2[key] instanceof Object && obj1[key] instanceof Object) {
        obj1[key] = deepMergeObj(obj1[key], obj2[key]);
      } else {
        obj1[key] = obj2[key];
      }
    }
  }
  return obj1;
}

/**
 * @param e onError event object
 * @returns void
 */
export const handleImgError = (e: any) => {
  const img = e.target as HTMLImageElement
  img.src = image_placeholder;
}

export function searchBiller(input: string, callback: (response: any) => void, errorCallback: () => void) {
  const payload = {
    data: { searchKey: input },
    hideLoader: true,
    callback: callback,
    errorCallback: errorCallback
  }
  store.dispatch(fetchSearchedBillers(payload));
};

export const fetchTranslatedData = (field: any, lang: string, key: string) => {
  return field?.translationData?.[lang]?.[key] ?? field?.[key]
}

export const getFavTxnValue = (key: string, favData: any) => {
  let val = ""
  if (!favData?.length) val = ""
  else {
    const ind = favData.findIndex((fav: any) => key === fav.key)
    if (ind === -1) val = ""
    else val = favData[ind]?.value
  }
  return val;
}

export const isEditableField = (acceptsAdhoc: boolean, field: any) => {
  const editable = field?.editable
  if (field?.type === GLOBAL.AMOUNT) return (acceptsAdhoc && editable)
  else return editable
}

export const extractValByPaths = (obj: any, path: string) => {
  path = path.replace(/\[([^\[\]]*)\]/g, '.$1.')
  const keys = path.split('.').filter(t => t !== '')
  return keys.reduce((xs: any, x: string) => {
    return xs?.[x] ?? null
  }, obj)
}

export const getMaxLengthForField = (field: any = {}, value: string = "") => {
  return (field?.type === GLOBAL.TEXT || field?.type === GLOBAL.STRING) ? value?.length : value
}


export const getMaxLenghtLimitPaybill = (fieldType: string) => {
  const validationConfig = store.getState()?.config?.launchConfig?.payBillsConfig?.validationConfig;
  const field = fieldType?.toLowerCase();
  return validationConfig?.[field]?.max
}

export const getListSlice = (list: any[], noOfElement: number = 4) => {
  return list.slice(0, noOfElement);
}

export const sendGA4PaybillEvent = (billerByCode: any, event: string) => {
  const billerCode = billerByCode?.value?.code;
  const category = eventCategory.PAYBILL;
  const action = `${PAYBILL_EVENTS.PAY_BILL}_${billerCode}_`;
  sendGA4Event({ category, action: `${action}${event}`, label: action });
}

export const sendPayBillEvents = ({eventType, ...rest}: SendEvent) => {
  sendEvent({ eventType: `${PAYBILL_EVENTS.PAY_BILL}_${eventType}`, ...rest });
}