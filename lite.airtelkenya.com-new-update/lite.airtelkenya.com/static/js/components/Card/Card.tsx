import { PropsWithChildren, ReactElement } from "react"

/**
 * Dynamic component.
 * Will be able to create any component using this.
 */
export const Card = ({ footer, footerStyle = "", header, headerStyle = "", children, childrenStyle = "", cardStyle = "" }: PropsWithChildren<CardProps>) => {

  return <div className={`card ${cardStyle}`}>
    <div className={`header ${headerStyle}`}>{header}</div>
    <div className={`body ${childrenStyle}`}>{children}</div>
    <div className={`footer ${footerStyle}`}>{footer}</div>
  </div>
}

interface CardProps {
  /**
   * header styled component
   */
  header?: ReactElement,
  /**
   * Style of header wrt to the card.
   * Eg: position of header within the card
   */
  headerStyle?: string,
  /**
  * footer styled component
  */
  footer?: ReactElement,
  /**
   * Style of footer wrt to the card
   */
  footerStyle?: string,
  /**
   * Style of all children in body div
   */
  childrenStyle?: string,

  /**
   * Card style
   */
  cardStyle?: string,
}

