import React from "react"
interface IDividerProps {
    isVertical?: boolean
    customStyle?: string
}
const Divider = ({ isVertical, customStyle }: IDividerProps) => {
    return (<>
        {!isVertical ? <hr className={customStyle ?? "hr w-full my-15 border-t border-[#E6E6E6]"} /> : null}
    </>)
}
export default React.memo(Divider)