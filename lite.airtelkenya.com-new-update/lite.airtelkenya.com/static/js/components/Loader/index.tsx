import { useEffect } from "react";
import "./style.scss";
import { useSelector } from "react-redux";
import { RootState } from "../../Redux";

const Loader = () => {
  const isLoading = useSelector((state: RootState) => state.globalStore?.isLoading);


  return (<>{
    isLoading ?
      <div className="loader-container">
        <div className="spinner"></div>
      </div> : null
  }</>
  )
}

export default Loader;