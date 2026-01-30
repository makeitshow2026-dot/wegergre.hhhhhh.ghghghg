import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import { getNoOfPreviousRoute } from "../helpers/commonHelpers";


export const useBackNavigation = (locationData: any) => {
  const navigate = useNavigate();
  const { type } = locationData || {};

  const getPreviousRouteNo:number = useMemo(()=>{
     return getNoOfPreviousRoute(type)
  },[type]);
  
  useEffect(() => {

      window.history.pushState({}, document.title, window.location.href);
      const onBackButtonEvent = () => {
        navigate(getPreviousRouteNo + 1);
      }
      window.addEventListener('popstate', onBackButtonEvent);
      return () => {
        window.removeEventListener('popstate', onBackButtonEvent);
      }
  }, []);



  return getPreviousRouteNo
}

