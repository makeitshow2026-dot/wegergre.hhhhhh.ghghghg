import { store } from "../Redux";
import { callGetLOB } from "../Redux/slices/globalSlice";
import { CHECK_LOB_TIMEOUT } from "../data/constants";
import { createGetLOBPayloadV2 } from "../helpers/loginHelper";
import { checkValidTimeDifference } from "../helpers/commonHelpers";
import { parseMsisdn } from "../utils/commonUtils";

/**
 * Checks if given number is a airtel prepaid number. Peform LOB api call and callbacks if cache is stale
 * @param msisdn 
 * @param successCallback 
 * @param errorCallback 
 * @returns true or false if cache exists. null if status will be updated through callback
 */
export const isPrepaidAirtelNum = (msisdn: string, successCallback: (isValid: boolean) => void, errorCallback: () => void, isBroadbandAllow?: boolean) => {
    const LOBCacheIsStale = isLOBCacheStale(msisdn);

    if (LOBCacheIsStale) {
        store.dispatch(callGetLOB(createGetLOBPayloadV2(
            msisdn,
            successCallback,
            errorCallback
        )));
        return null;
    }

    const checkLobData = store?.getState()?.globalStore?.checkLobData;
    const backendCompatMsisdn = parseMsisdn(msisdn);
    const lobObj = checkLobData?.[backendCompatMsisdn];
    return (isBroadbandAllow && lobObj?.isBroadband) || (lobObj.isAirtel && !lobObj.isPostpaidNum);
}

function isLOBCacheStale(msisdn: string) {
    const checkLobData = store?.getState()?.globalStore?.checkLobData;
    const backendCompatMsisdn = parseMsisdn(msisdn);
    const LOBCacheIsStale = !checkLobData?.[backendCompatMsisdn] || checkValidTimeDifference(checkLobData?.[backendCompatMsisdn]?.timeStamp, CHECK_LOB_TIMEOUT);
    return LOBCacheIsStale;
}