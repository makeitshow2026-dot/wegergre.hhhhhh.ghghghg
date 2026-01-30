import { icRefresh } from "../../config/icons";
import Icon from "../Icon";
import SpinnerLoader from "../Loader/SpinnerLoader";

interface IpropsButton {
  handleClick: () => void;
  isDisable?: boolean;
  text: string;
  customStyle?: string;
  isIcnReq?: boolean;
  isLoading?: boolean;
  id?: string;
}
const Button = ({ handleClick, isDisable, text, customStyle, isIcnReq = false, isLoading, id }: IpropsButton) => {

  const onHandleClick = () => {
    handleClick()
  }

  return (
    <button id={id} tabIndex={0} className={`${customStyle ? customStyle : 'w-full bg-violet-400 rounded-[2rem] text-white font-medium text-center text-14 py-5'} opacity-${isDisable ? 50 : 200} ${isDisable ? 'pointer-events-none' : ''}`} onClick={onHandleClick}>
      <div className="flex justify-center items-center gap-5">
        {isIcnReq ? < div className="flex h-[15px] w-[15px]">
          <Icon name={icRefresh} height={15} width={15} />
        </div> : null}
        <div>
          {text}
        </div>
        {isLoading && <SpinnerLoader />}
      </div>
    </button >
  )
}

export default Button