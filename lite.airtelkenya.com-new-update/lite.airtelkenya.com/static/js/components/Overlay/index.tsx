
interface Props {
  children: React.ReactNode;
}

const Overlay: React.FC<Props> = (props) => {
  return (
    <div className="overlay fixed top-0 left-0 w-full h-full bg-black bg-opacity-90 z-10">
      {props.children}
    </div>
  )
}

export default Overlay;