import React from "react"

const SpinerLoader = ({ height = "18", width = "18" }) => {
  return (
    <div className={`h-${height} w-${width} border-4 border-solid border-red-500 border-t-white rounded-full animate-spin block mx-2`} />
  )
}

export default React.memo(SpinerLoader)