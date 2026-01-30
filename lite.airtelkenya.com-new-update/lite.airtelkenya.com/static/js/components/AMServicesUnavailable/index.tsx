import React from "react";
import { getText } from "../../helpers/translateHelper";
import icons from "../../config/icons";
import { AM_SERVICE_DOWN } from "../../data/constants";
import Icon from "../Icon";

interface IServicesProps {
  errorMsg?: string,
  isRefreshIcon?: boolean,
  refreshCallback?: () => void
}

const AMServicesUnavailable = ({ errorMsg, isRefreshIcon = true, refreshCallback }: IServicesProps) => {

  const handleRefresh = () => {
    refreshCallback && refreshCallback();
  }

  return (
    <div className="flex gap-10">
      <div id="am-service-down-err"
        className={`w-full px-5 py-[4px]  flex justify-between cursor-pointer text-14 items-center text-pigmentRed `}
      >
        {errorMsg ?? getText(AM_SERVICE_DOWN)}
      </div>
      {isRefreshIcon ? <div onClick={handleRefresh} className="self-center">
        <Icon name={icons.refreshIconWithBorder} width={34} height={34} />
      </div> : null}
    </div>
  )
}

export default AMServicesUnavailable;