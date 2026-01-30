import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../Redux";
import { fetchS3Img } from "../Redux/slices/globalSlice";
import { SPRITE_CONTAINER_ID } from "../data/constants";
import svg_sprite from "../components/Icon/svg_sprite.svg";

export const useSvgSprite = () => {
  const dispatch = useDispatch(), isEnabled = process.env.REACT_APP_IS_CDN_ENABLED === "true",
  hasError = useSelector((state: RootState) => state?.globalStore?.svgSpriteHasError);

  useEffect(() => {
    const handleSvgInjection = (svgData: any) => {
      const spriteContainer = document.createElement("div");
      spriteContainer.id = SPRITE_CONTAINER_ID;
      spriteContainer.style.cssText = "position:absolute; width:0; height:0; overflow:hidden;";
      spriteContainer.innerHTML = svgData;
      document.body.appendChild(spriteContainer);
    };

    const fetchAndInjectSvg = async() => {
      try {
        const response = await fetch(svg_sprite);
        const svgContent = await response.text();
        handleSvgInjection(svgContent);
      } catch (error) {
        console.error("Failed to fetch local SVG sprite:", error);
      }
    }

    if (isEnabled) {
      if (!hasError && document.getElementById(SPRITE_CONTAINER_ID)) return;

      dispatch(
        fetchS3Img({
          data: { imgName: "svg_sprite.svg" },
          callback: handleSvgInjection,
          hideLoader: true
        })
      );
    } else {
      fetchAndInjectSvg()
    }
  }, [dispatch]);
};