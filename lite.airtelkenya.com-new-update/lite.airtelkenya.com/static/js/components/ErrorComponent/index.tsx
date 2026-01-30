import { useEffect } from "react"
import { sendTransactionLimitLinkEvent } from "../../helpers/eventHelper";
import { useSelector } from "react-redux";
import { APP_DOWNLOAD_LINK_ID } from "../../data/constants";

export interface ErrorProps {
  errorMessage: string,
  customStyle?: string
}
export function ErrorComponent({ errorMessage, customStyle = "error text-14 text-red-500 mt-8 [&>u]:text-[#0980FC]" }: ErrorProps) {
  const downloadLink = useSelector((state: any) => state?.config?.launchConfig?.downloadLink);

  useEffect(() => {
    const link = document.getElementById(APP_DOWNLOAD_LINK_ID);
    if (!!link)
      link.addEventListener("click", onLinkClick);
    return () => {
      if (!!link)
        link.removeEventListener("click", onLinkClick);
    };
  }, []);

  function onLinkClick() {
    sendTransactionLimitLinkEvent();
    window.location.href = downloadLink;
  }

  return <div className={customStyle} dangerouslySetInnerHTML={{ __html: errorMessage }} />
}