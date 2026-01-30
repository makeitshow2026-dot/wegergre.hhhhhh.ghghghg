import { useSelector } from "react-redux";
import { RootState } from "../Redux";
import { createLabel } from "../helpers/translateHelper";

const useText = () => {
  const translations = useSelector((state: RootState) => state?.translationStore?.translations)

  const getText = (key: string, ...args: string[]): string => {
    if (!translations?.[key]) {
      return key;
    }
    return createLabel(translations[key], args);
  }

  return { getText }
}

export default useText