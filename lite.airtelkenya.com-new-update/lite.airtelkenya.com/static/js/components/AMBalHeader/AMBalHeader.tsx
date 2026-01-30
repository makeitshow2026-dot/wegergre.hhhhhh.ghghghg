import { PropsWithChildren } from "react"

export const AMBalHeader = ({ headerStyle = "", children }: PropsWithChildren<AMHeaderProp>) => {
  return <div className={`am-header ${headerStyle}`}>
    {children}
  </div>
}

interface AMHeaderProp {
  headerStyle?: string
}