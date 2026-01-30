export function NavigationCtaV2({ componentStyle, text, textStyle, clickHandler }: NavigationCtaV2Prop) {
  return <button tabIndex={0} className={`navigation-cta-v2 rounded-[5px] min-w-[123px] w-full ${componentStyle}`} onClick={clickHandler}>
    <div className={`label ${textStyle}`}>{text}</div>
  </button>
}

export interface NavigationCtaV2Prop {
  text: string;
  textStyle: string;
  componentStyle: string
  balType?: any
  clickHandler: () => void;
}
