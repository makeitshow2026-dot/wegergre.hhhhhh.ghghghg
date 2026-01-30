import { useEffect, useState } from "react";
import { COMBO_AND_MORE } from "../../data/constants";
import { getPhoneNumberFromLs } from "../../utils/commonUtils";
import { useDispatch, useSelector } from "react-redux";
import { callFetchLoanProducts } from "../../Redux/slices/loanSlice";
import { getVendorId } from "../../utils/loanDetails";
import { RootState } from "../../Redux";

const useFetchProduct = (isFetchData = true,handleSuccessCallback?:(res:any)=>void) => {

  const vendorId = getVendorId();

  const { loanCategoryList, loanType } = useSelector((state: RootState) => state?.config?.launchConfig?.loanConfig);
  const loanProducts = useSelector((state: RootState) => state.loanStore.loanProducts?.[vendorId]?.products ?? {});

  const [isProductFetching, setProductFetching] = useState<boolean>(false);

  const dispatch = useDispatch();
  const createFetchLoanProductsPayload = () => {
    const categories = loanCategoryList?.filter((item: string) => item !== COMBO_AND_MORE);
    return {
      data: {
        msisdn: getPhoneNumberFromLs(),
        vendorId,
        loanType,
        categories
      },
      callback: (res:any) => {
        setProductFetching(false)
        handleSuccessCallback?.(res)
      },
      hideLoader: true
    }
  }

  useEffect(() => {
    if (isFetchData) {
      setProductFetching(true)
      dispatch(callFetchLoanProducts(createFetchLoanProductsPayload()));
    }
  }, [dispatch]);

  return { isProductFetching, loanCategoryList, loanProducts }
}

export default useFetchProduct