import { useEffect, useMemo, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router"
import NavTabs from "../../components/NavTabs";
import BundleList from "./BundleList";
import { Skeleton } from "../../components/SkeletonCard";
import {
  getIsGuestUser,
  getPhoneNumberFromLs,
  removePrefix,
  validateInputPrefixedMsisdn,
  validatePrefixedMsisdnLen,
  isDualCurrency,
  isDarkModeEnabled,
  checkAndUpdateOfflinePopupFlag
} from "../../utils/commonUtils";
import { RootState } from "../../Redux";
import { getText } from "../../helpers/translateHelper";
import { headings, SOME_ERR, BUNDLE_ERROR_CODES, PHONE_NUMBER, AIRTEL_MONEY, AIRTEL_MONEY_PUSH, COMBO_KEY, INIT, VIEW_ALL, DEFAULT_ACTIVE_NAV_CLASS, DATA_CAPS } from "../../data/constants";
import { PrefixedMsisdn, IPaymentOptionsLocData, ICurrScreen, IBundleResult, IBuyBundleV2 } from "../../config/commonInterfaces"
import { isPrepaidAirtelNum } from "../../helpers/lobHelper"
import { ToastNotifyError } from "../../components/ToastNotify"
import { parseMsisdn, selfUser } from "../../utils/commonUtils";
import { callFetchBundles } from "../../Redux/slices/bundleSlice";
import { PAYMENT_METHODS_ROUTE, buyBundle } from "../../routes/routeConstants"
import { parseBenefitMsg } from "./buyBundleHelper";
import { sendGA4Event } from "../../services/ga4";
import { getLocalStorage } from "../../utils/localStorage";
import { handleMsisdnPaste } from "../../helpers/commonHelpers";
import { BuyBundleDualCurrency } from "../../components/BuyBundleDualCurrency";
import { getDefaultVendor, getRepayLoanDetails, isLoanFeatureEnable } from "../../utils/loanDetails";
import Icon from "../../components/Icon";
import { sendBuyBundleEvent } from "../../helpers/eventHelper";
import { isDisplayBestSellerSectionEnbaled } from "../../helpers/dashboardHelpers";
import { DASHBOARD_EVENTS } from "../../data/eventActions";
import { eventCategory } from "../../data/events";
import { ic_blue_frwd } from "../../config/icons";
import useCheckTransactionLimit from "../../hooks/useCheckTransactionLimit";
import LoanInfoCard from "../AirtimeLoan/components/LoanInfoCard";

export default function BuyBundlev2(props: IBuyBundleV2) {
  const { showBestSellerOnly = false } = props,
    dispatch = useDispatch(),
    navigate = useNavigate(),

    msisdn: string = useLocation()?.state?.msisdn,

    msisdnLength = useSelector((state: RootState) => state?.config?.launchConfig?.msisdnLength),
    phoneCode = useSelector((state: RootState) => state?.config?.launchConfig?.phoneCode),
    buyBundleConfig = useSelector((state: RootState) => state?.config?.launchConfig?.buyBundleConfig),
    currency = useSelector((state: RootState) => state.config?.basicConfig?.currency[0]),
    { loanType } = useSelector((state: RootState) => state.config?.launchConfig?.loanConfig),
    isGuestUser = getIsGuestUser(),
    tabsData = buyBundleConfig?.tabsId?.map(id => { return { ...id, heading: getText(id.heading), id: id.heading } }) || [],
    bundleEventObj = buyBundleConfig?.bundleEventObj,
    bundleGuestEventObj = buyBundleConfig?.bundleGuestEventObj,
    bundleStore = useSelector((state: RootState) => state?.bundleStore),
    bundles = bundleStore?.bundles,
    storedMsisdn = bundleStore?.msisdn,
    bestSellerDisplaylimit = useSelector((state: RootState) => state?.config?.launchConfig?.dashboardConfig?.bestSellerBundleCardConfig?.bundleCount),
    isOnline = useSelector((state: RootState) => state?.globalStore?.isOnline),

    loggedInUsersMsisdn = getPhoneNumberFromLs(),
    defaultMsisdn = msisdn || loggedInUsersMsisdn,
    [currScrren, _setCurrentScreen] = useState<ICurrScreen>(tabsData?.[0]),
    [inputMsisdn, _setInputMsisdn] = useState<PrefixedMsisdn>({ value: defaultMsisdn }),
    [msisdnErrorMsg, setMsisdnErrorMsg] = useState(""),
    [LOBIsValid, setLOBValid] = useState(!!defaultMsisdn),
    [bundleData, setBundleData] = useState<any>({}),
    [bundleLoading, setBundleLoading] = useState(!!defaultMsisdn),
    [bundleInfo, setBundleInfo] = useState<any>({}),
    [dualCurrencyFlag, setDualCurrencyFlag] = useState(false),
    vendor = getDefaultVendor(),
    { vendorId, amountPending } = getRepayLoanDetails(),
    displayBestSellerSection = isDisplayBestSellerSectionEnbaled();

  useCheckTransactionLimit();

  useEffect(() => {
    if (shouldFetchBundle()) {
      fetchBundle(defaultMsisdn);
    } else {
      setBundleData((bundles as unknown as IBundleResult)?.result);
      setBundleLoading(false);
    }
    sendBuyBundleEvent(INIT);
  }, [showBestSellerOnly, displayBestSellerSection]);

  const getNavTabActiveClass = useMemo(() => (
    showBestSellerOnly ? {
      navOptionClass: "bg-darkGray after:border-t-[12px] after:border-t-darkGray",
      selectedHeadingClass: "text-whiteColor"
    } : DEFAULT_ACTIVE_NAV_CLASS
  ), [showBestSellerOnly]);

  const shouldFetchBundle = (): boolean => {
    return isOnline && defaultMsisdn !== storedMsisdn && (showBestSellerOnly ? displayBestSellerSection : !displayBestSellerSection);
  }

  const setInputMsisdn = (value: string) => {
    const newMsisdn = { ...inputMsisdn, value }
    _setInputMsisdn(newMsisdn);
    return newMsisdn;
  };

  /*
  * Allow entering only valid msidn
  */
  function handleMsisdnChange(input: string): void {

    //validate msisdn
    if (!input) {
      setInputMsisdn("");
      return;
    }

    //validate msisdn chars && validate msisdn len
    if (!validateInputPrefixedMsisdn(input, phoneCode, msisdnLength)) {
      return;
    }
    setBundleData({});
    setInputMsisdn(input);
    setMsisdnErrorMsg("");

    validateLOB({ value: input });

    if (validatePrefixedMsisdnLen(input, phoneCode, msisdnLength)) {
      const msisdn = getLocalStorage(PHONE_NUMBER);
      sendGA4Event({ category: "buy-bundle", action: isGuestUser ? "g_buybndl_recnum_entered" : "buybndl_recnum_entered" });
      if ((input === msisdn) ||
        (input === (phoneCode + msisdn)) ||
        (input === ('0' + msisdn)))
        !isGuestUser && sendGA4Event({ category: "buy-bundle", action: "buybndl_recipinamenum_entered_self" });
      else {
        !isGuestUser && sendGA4Event({ category: "buy-bundle", action: "buybndl_recipinamenum_entered_others" });
      }
    }
  }

  /**
   * Run only after valid msisdn entered
   */
  function validateLOB(prefixdMsisdn: PrefixedMsisdn) {
    const input = removePrefix(prefixdMsisdn);
    if (!validatePrefixedMsisdnLen(input, phoneCode, msisdnLength)) {
      setLOBValid(false);
      return;
    }

    //handle last digit entered
    const successCallback = (isValid: boolean, isBroadband: boolean = false) => {
      const isValidBundleCase = isValid || isBroadband;
      setLOBValid(isValidBundleCase);
      if (!isValidBundleCase) {
        setBundleLoading(false)
        setMsisdnErrorMsg(getText(headings.PLEASE_ENTER_PREPAID_OR_HYBRID_NUM));
      } else {
        sendGA4Event({ category: "buy-bundle", action: `buybndl_recipinamenum_entered_${isBroadband ? 'hbb' : 'prepaid'}` });
        fetchBundle(input);
      }
    }
    const errorCallback = () => {
      setBundleLoading(false);
      setLOBValid(false);
      ToastNotifyError(getText(SOME_ERR));
    }

    setBundleLoading(true)
    const result = isPrepaidAirtelNum(input, successCallback, errorCallback, true);
    if (result != null) {
      setLOBValid(result);
    }
  }

  function resetMsisdnOnClick() {
    setInputMsisdn("");
    setMsisdnErrorMsg("");
    setBundleData({});
  }

  function getCurrentScreen(screen: ICurrScreen) {
    _setCurrentScreen(screen);
  }

  const fetchBundle = (input = '') => {
    const recipientMsisdn = input ? parseMsisdn(input) : loggedInUsersMsisdn;
    const isLoanEnableForSelf = isLoanFeatureEnable() && selfUser(input)

    let payload = {
      data: {
        "requestingMsisdn": loggedInUsersMsisdn,
        "recipientMsisdn": recipientMsisdn,
        "bundleAllowedCategories": buyBundleConfig?.bundleAllowedCategories,
        "bundleAllowedPeriodsWithOrder": buyBundleConfig?.bundleAllowedPeriodsWithOrder,
        vendorId: isLoanEnableForSelf ? vendor?.vendorId : undefined,
        loanType: isLoanEnableForSelf ? loanType : undefined
      },
      hideLoader: true,
      callback: function (response: any = {}) {
        setBundleLoading(false)
        if (response?.statusCode && BUNDLE_ERROR_CODES.includes(response?.statusCode) && response?.message) {
          ToastNotifyError(response?.message);
        } else {
          const respData = { ...response?.result };
          let bundleDataCat = [...respData?.category || []]
          buyBundleConfig?.comboTabCategoriesOrder?.forEach((category, ind) => {
            const comboInd = bundleDataCat.findIndex((cat: any) => cat?.categoryId.toUpperCase() === category.toUpperCase())
            if (comboInd > -1) {
              const comboItem = bundleDataCat[comboInd];
              bundleDataCat.splice(comboInd, 1)
              bundleDataCat.splice(ind, 0, comboItem)
            }
          })
          respData.category = [...bundleDataCat]
          setBundleData(respData)
        }
      }
    }
    dispatch(callFetchBundles(payload));
  }

  const handlePackSelect = (data: any) => {
    if (!checkAndUpdateOfflinePopupFlag()) return;
    const benefitsMsg = parseBenefitMsg(data).map(x => {
      return `${x.value} ${x.unit}`
    })
    const isDualCurr = isDualCurrency();
    const bundleInfo = {
      operator: '',
      categoryId: data?.categoryId,
      bundleCategory: data?.categoryName,
      amount: data?.price,
      otherAmount: isDualCurr ? data?.price : undefined,
      txnFee: 0,
      msisdn: removePrefix({ value: inputMsisdn.value }),
      heading: getText(headings.BUYING_BUNDLE_FOR_FOR_ALL_CAPS),
      benefitsName: `(${getText(data?.categoryName.toUpperCase())})`,
      benefitsMsg: benefitsMsg.join(', '),
      productCode: data?.packId,
      currency: currency,
      paymentMode: isGuestUser ? AIRTEL_MONEY_PUSH : AIRTEL_MONEY,
      isGuestUser,
      packName: data?.packName ?? '',
      loanAvailable: bundleData?.loanAvailable,
      loanEligible: data?.loanEligible,
      serviceFee: data?.loanServiceFee,
      subType: data?.loanSubType,
      vendorId,
      amountPending
    }
    if (isDualCurr) {
      setBundleInfo(bundleInfo)
      handleToggleDualCurrencyModal();
    } else {
      const paymentOptionsLocData: IPaymentOptionsLocData = {
        from: buyBundle.BUNDLE_MENU,
        data: {
          ...bundleInfo
        }
      }
      navigate(PAYMENT_METHODS_ROUTE, { state: paymentOptionsLocData });
      handleEvents(data)
    }
  }

  /**
   * 
   * @description The function is to check if current selected screen has any kind of bundle to buy for user or not.
   * @returns boolean type value which determines to show list of bundles or the no bundle availability message.
   */
  const hasBundleCategory = (): boolean => {
    const currScr = currScrren?.id?.toUpperCase();
    const hasBestOffer = bundleData?.bestOffer?.category?.some((category: any) => category?.categoryId?.toUpperCase() === currScr && category?.packs?.length);
    const hasCategoryBundles = !hasBestOffer && bundleData?.category?.some((category: any) => category?.categoryId?.toUpperCase() === currScr && category?.bundles && Object.keys(category?.bundles)?.some((key: any) => category.bundles?.[key]?.length));
    return hasBestOffer || hasCategoryBundles;
  }

  const handleToggleDualCurrencyModal = () => {
    setDualCurrencyFlag(!dualCurrencyFlag)
  }

  const handleNext = (currency: string, updatedAmount: string) => {
    const paymentOptionsLocData: IPaymentOptionsLocData = {
      from: buyBundle.BUNDLE_MENU,
      data: { ...bundleInfo, currency, amount: updatedAmount }
    }
    navigate(PAYMENT_METHODS_ROUTE, { state: paymentOptionsLocData });
    handleEvents(bundleInfo)
  }

  const handleEvents = (bundleObj: any) => {
    const eventCategory = (bundleObj?.categoryId || "").toLowerCase();
    sendGA4Event({ category: "buy-bundle", action: isGuestUser ? "g_buybndl_bndlselected" : "buybndl_bndlselected" });
    if (bundleObj?.isBestOffer) {
      sendGA4Event({ category: "buy-bundle", action: isGuestUser ? "g_buybndl_bndlselected_bestsell" : "buybndl_bndlselected_bestsell" });
      if (isGuestUser && bundleGuestEventObj?.[eventCategory]?.BESTOFFER) {
        sendGA4Event({ category: "buy-bundle", action: `${bundleGuestEventObj?.[eventCategory]?.BESTOFFER}` });
      } else if (bundleEventObj?.[eventCategory]?.BESTOFFER) {
        sendGA4Event({ category: "buy-bundle", action: bundleEventObj?.[eventCategory]?.BESTOFFER });
      }
    }
    else if (isGuestUser && bundleGuestEventObj?.[eventCategory]?.SELECT) {
      sendGA4Event({ category: "buy-bundle", action: `${bundleGuestEventObj?.[eventCategory]?.SELECT}` });
    } else if (bundleEventObj?.[eventCategory]?.SELECT) {
      sendGA4Event({ category: "buy-bundle", action: bundleEventObj?.[eventCategory]?.SELECT });
    }
    sendGA4Event({ category: "buy-bundle", action: isGuestUser ? `${bundleGuestEventObj?.[eventCategory]?.SELECT}` : bundleEventObj?.[eventCategory]?.SELECT });
  }

  const handleViewAll = () => {
    if (checkAndUpdateOfflinePopupFlag()) {
      navigate(buyBundle.BUNDLE_MENU)
      sendGA4Event({ category: eventCategory.DASHBOARD, action: DASHBOARD_EVENTS.BESTSELLER_VIEW_ALL_CLICKED });
    }
  }

  const getBestSellerBundleList = (packs: any) => {
    let bestOffersPacks = packs;
    if (showBestSellerOnly) {
      bestOffersPacks = packs?.slice(0, bestSellerDisplaylimit);
    }
    return bestOffersPacks;
  }

  const displayBestOfferBundles = (category: any) => {
    const packs = getBestSellerBundleList(category?.packs);
    return !!packs?.length ? packs.map((packs: any) => {
      return (
        <>
          <BundleList packsData={packs} onSelectPack={handlePackSelect} activeTab={currScrren.id} />
        </>
      );
    })
      : showBestSellerOnly ? (
        <div className="mt-[25px] font-medium text-center text-[16px] text-textColorPrimary">
          {getText(headings.NO_BUNDLE_AVAILABILITY_TEXT)}
        </div>
      ) : null
  }

  return (
    <>
      <div className={`buyBundle_wrapper ${!showBestSellerOnly ? "p-15" : ""}`}>
        {!showBestSellerOnly ? <div className="enter-numbe-bx rounded-t-[10px] shadow-[0_3px_6px_#455B6314] bg-secondaryBackgroundColor py-[10px] px-[20px]">
          <label id="buy-bundle-enter-num-heading" className="text-14 text-textColorSecondary pb-[5px] d-block">
            {getText(headings.ENTER_NUMBER)}
          </label>
          <div className="enter-number relative ">
            <input
              id="buy-bundle-enter-msisdn"
              type="text"
              inputMode="tel"
              className="text-18 bg-secondaryBackgroundColor text-textColorSecondary border-b border-[#f2f2f2] font-[700] w-full pr[40px] pb-[10px] !select-all"
              onChange={(e) => handleMsisdnChange(e.target.value)}
              value={inputMsisdn?.value}
              onPaste={(e) => handleMsisdnPaste(e, handleMsisdnChange)}
            />

            {!!inputMsisdn?.value?.length && <div id="buy-bundle-msisdn-cross" onClick={resetMsisdnOnClick} className="absolute right-0 top-[-4px] opacity-[.55] w-[31px]">
              <Icon name={isDarkModeEnabled() ? "ic_close_white" : "ic_close"} width={24} height={24} />
            </div>
            }
            <div className="pt-10">
              <LoanInfoCard type={DATA_CAPS} />
            </div>
            {msisdnErrorMsg && (
              <p className="number-error-messagge text-12 text-red-500 font-[500] mb-10 mt-4">
                {msisdnErrorMsg}
              </p>
            )}
          </div>
        </div> : null}
        {/* End Enter numbe Bx */}
        {
          (LOBIsValid && !msisdnErrorMsg && !!inputMsisdn?.value?.length) && (
            <div className={`data_bundle rounded-t-[10px] shadow-[0_3px_12px_#455B6314] bg-secondaryBackgroundColor p-[10px] ${!showBestSellerOnly ? "mt-[15px]" : ""}`}>
              {showBestSellerOnly ? <div className="flex items-center justify-between">
                <h4 className="text-16 text-textColorSecondary font-[900] my-[10px] ml-[12px]">
                  {getText(headings.BEST_SELLERS)}
                </h4>
                <div className="flex items-center pr-12">
                  <span className="text-16 font-[500] mr-[12px] text-[#0681FC] flex" onClick={handleViewAll}>
                    {getText(VIEW_ALL)}
                  </span>
                  <Icon
                    name={ic_blue_frwd}
                    height={10}
                    width={6}
                  />
                </div>
              </div> : null}
              <NavTabs
                navStyle={"voice-cta flex-1 flex flex-col px-15 py-7 min-h-[56px]"}
                headingStyle={`heading ${showBestSellerOnly ? "text-textColorPrimary" : "text-melanzaneColor"} text-22 xss:text-19 xs:text-20 font-bold text-center`}
                init={0}
                data={tabsData}
                currScrren={currScrren}
                setCurrentScreen={getCurrentScreen}
                activeClass={getNavTabActiveClass}
              />
              {bundleLoading && <Skeleton getskeletonCardList={true} />}
              {hasBundleCategory() ?
                <div className="bundle_card mt-[15px]">
                  {bundleData?.bestOffer?.category?.map((category: any) => {
                    return (
                      <>
                        {
                          (category?.categoryId?.toUpperCase() === currScrren?.id?.toUpperCase()) && (
                            <>
                              {!showBestSellerOnly && !!category?.packs?.length ? (
                                <h4 className="text-14 text-textColorSecondary font-[700]">
                                  {getText(headings.BEST_SELLERS)}
                                </h4>
                              ) : null}
                              {displayBestOfferBundles(category)}
                            </>
                          )
                        }
                      </>
                    );
                  })}
                  {!showBestSellerOnly ? bundleData?.category?.map((category: any) => {
                    return (
                      <>
                        {
                          ((category?.categoryId?.toUpperCase() === currScrren.id?.toUpperCase()) ||
                            (currScrren?.id?.toUpperCase() === tabsData?.[tabsData?.length - 1]?.id?.toUpperCase() && tabsData?.findIndex(cat => cat?.id?.toUpperCase() === category?.categoryId?.toUpperCase()) === -1)
                          ) &&
                          category?.bundles && Object.keys(category?.bundles).map((bundleType: any, index: number) => {
                            return (
                              <>
                                {!!category?.bundles[bundleType]?.length && (
                                  <h4 className="text-14 text-textColorSecondary font-[700] mt-[30px]">
                                    {(category?.categoryId?.toUpperCase() === currScrren.id?.toUpperCase()) ?
                                      (currScrren?.id?.toUpperCase() === COMBO_KEY ? `${getText(currScrren.id?.toUpperCase())} · ${getText(bundleType)}` : getText(bundleType)) :
                                      (index === 0 ? getText(category?.categoryName) : null)}
                                  </h4>
                                )}
                                {!!category?.bundles[bundleType]?.length &&
                                  category?.bundles[bundleType]?.map((packs: any) => {
                                    return (
                                      <>
                                        <BundleList packsData={packs} onSelectPack={handlePackSelect} activeTab={currScrren.id} />
                                      </>
                                    );
                                  })}
                              </>
                            );
                          })
                        }
                      </>
                    );
                  }) : null}
                </div> : (
                  !bundleLoading && <div id="no-bundle-found" className="mt-[25px] font-medium text-center text-[16px] text-textColorPrimary">
                    {getText(headings.NO_BUNDLE_AVAILABILITY_TEXT)}
                  </div>
                )}
            </div>
          )
        }
      </div>
      {
        dualCurrencyFlag ? <BuyBundleDualCurrency data={bundleInfo} closeModal={handleToggleDualCurrencyModal} handleNext={handleNext} /> : null
      }
    </>
  );
}
