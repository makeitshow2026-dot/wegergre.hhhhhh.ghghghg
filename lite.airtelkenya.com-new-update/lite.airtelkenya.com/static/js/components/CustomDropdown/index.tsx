import { useRef, useState } from "react"
import icons from "../../config/icons";
import { useOnClickOutside } from "usehooks-ts";
import { CustomDropdownProps, IOption } from "../../config/commonInterfaces";
import Divider from "../Divider";
import { isDarkModeEnabled, isSmallDevice } from "../../utils/commonUtils";
import Icon from "../Icon";

const CustomDropdown: React.FC<CustomDropdownProps> = ({ options, onSelect, selectedOption, selectedHeading, isDisable, optionKey, heading, label, dropDownClass, optionClass }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const handleClickOutside = (event: MouseEvent | TouchEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
      setIsOpen(false);
    }
  }

  useOnClickOutside(dropdownRef, handleClickOutside)

  const handleToggleDropdown = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    setIsOpen(!isOpen);
  };

  const handleOptionClick = (option: IOption): void => {
    onSelect(option);
    setIsOpen(false);
  };

  const getDownIcn = () => {
    return <span className='down-icn flex justify-end'>
      <Icon name={isDarkModeEnabled() ? "down-icon-white" : icons.downIcn} width={24} height={24} />
    </span>;
  }

  return (
    <div className={`custom-dropdown ${dropDownClass}`} ref={dropdownRef}>
      <button tabIndex={0} className={`dropdown-header flex justify-between w-full pb-8 h-[30px] ${isDisable ? "pointer-events-none opacity-50" : ""}`} onClick={handleToggleDropdown}>
        {!!selectedOption[optionKey] ?
          <div className='selected-option h-full text-14 flex justify-between text-text-textColorPrimary items-center w-full '>
            {selectedHeading && !isOpen && <span className='selected-heading text-12 text-text-textColorPrimary font-[300]  capitalize absolute left-15 top-8 opacity-80'>
              {label}
            </span>}
            <span className={`operator-icn flex items-center capitalize ${selectedHeading && !isOpen ? 'pt-12' : ''}`}>
              {selectedOption[optionKey]}
            </span>
            {getDownIcn()}
          </div>
          :
          <>
            <span className={`operator-icn flex items-center capitalize ${isSmallDevice() ? "!block truncate" : ""}`}>
              {heading}
            </span>
            {getDownIcn()}
          </>
        }
      </button>
      {isOpen && (
        <div className={`dropdown-options ${optionClass ? optionClass : "mt-6 border-[#DBDBDB] border px-12 py-18 absolute left-0 right-0 w-[96%] mx-auto bg-secondaryBackgroundColor z-10"}`}>
          {options.map((option: any, i: number) => (
            <>
              <button
                key={i}
                className="dropdown-option flex items-center text-textColorPrimary text-14 mb-5 pt-15 first:pt-0 [&:nth-last-child(2)]:mb-[-12px]"
                onClick={() => handleOptionClick(option)}
                tabIndex={2}
                autoFocus={i === 0}
              >
                {option[optionKey]}
              </button>
              <Divider customStyle="absolute left-0 right-0 border-t border-[#E6E6E6] last:hidden" />
            </>
          ))}
        </div>
      )}
    </div>
  )
}

export default CustomDropdown;