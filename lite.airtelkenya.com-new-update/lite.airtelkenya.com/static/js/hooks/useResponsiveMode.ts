import { useEffect, useState, useMemo } from "react";
import { useDispatch } from "react-redux";
import { updateIsDesktopView } from "../Redux/slices/globalSlice";

type ResponsiveMode = "mobile" | "tablet" | "desktop";

const getMode = (width: number): ResponsiveMode => {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
};

export function useResponsiveMode(rootId: string = "root") {
  const dispatch = useDispatch();

  const getInitialMode = (): ResponsiveMode => {
    if (typeof window === "undefined") return "desktop"; // SSR fallback
    return getMode(window.innerWidth);
  };

  const [mode, setMode] = useState<ResponsiveMode>(getInitialMode);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = document.getElementById(rootId);
    if (!root) return;

    const applyMode = (newMode: ResponsiveMode) => {
      // reset old classes
      root.classList.remove("mobile", "tablet", "desktop");
      // add current mode
      root.classList.add(newMode);

      // dispatch redux action
      dispatch(updateIsDesktopView(newMode === "desktop"));
    };

    const updateMode = (width: number) => {
      const newMode = getMode(width);
      setMode((prev) => (prev === newMode ? prev : newMode));
      applyMode(newMode);
    };

    // ✅ Initial update
    updateMode(window.innerWidth);

    const handleResize = () => updateMode(window.innerWidth);
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = useMemo(() => mode === "mobile", [mode]);
  const isTablet = useMemo(() => mode === "tablet", [mode]);
  const isDesktop = useMemo(() => mode === "desktop", [mode]);

  return { mode, isMobile, isTablet, isDesktop };
}
