import { useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../Redux";
import { getAuthTokenFromLs, isDarkModeAllow } from "../utils/commonUtils";
import { updateUserConfig } from "../helpers/userInfoHelper";

const useDarkMode = (addListner?: boolean) => {
  const darkModeEnabled = useSelector((state: RootState) => state?.home?.userInfo?.userConfig?.darkModeEnabled);
  const darkModeAllow = useMemo(()=>isDarkModeAllow(),[darkModeEnabled]);
  const authToken = getAuthTokenFromLs();
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  useEffect(() => {
    if (mediaQuery.matches && !darkModeEnabled && addListner) {
      handleDarkMode(true)
    }
  }, []);

  useEffect(() => {
    changeDarkMode(darkModeEnabled)
  }, [darkModeEnabled])


  useEffect(() => {
    if (addListner) {
      const handleDarkModeChange = (event: any) => {
        if (event.matches && !darkModeEnabled) {
          handleDarkMode(true)
        }
      }

      mediaQuery.addEventListener('change', handleDarkModeChange);
      return () => {
        mediaQuery.removeEventListener("change", handleDarkModeChange);
      }
    }
  }, [darkModeEnabled, mediaQuery])

  const handleDarkMode = (darkMode: boolean) => {
    if (!darkModeAllow || !authToken) {
      return
    }
    updateUserConfig({ darkModeEnabled: darkMode })
  }

  const changeDarkMode = (darkMode: boolean) => {
    const darkModeFlag = darkModeAllow && darkMode
    document.body.style.backgroundColor = darkModeFlag ? '#0F0F0F' : '#FAFAFA';
    darkModeFlag ? document.documentElement.classList.add('dark') : document.documentElement.classList.remove('dark');
  }

  return { isDarkMode: darkModeEnabled, handleDarkMode }

}

export default useDarkMode