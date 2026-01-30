import { useSelector } from "react-redux";

import { RootState } from "../../Redux";
import useExit from "../../hooks/useExit";
import { Dashboard } from "../../features/Dashboard";
import { useDashboardData } from "../../hooks/useDashboardData";
import ErrorBoundaryUI from "../../components/ErrorBoundary/ErrorBoundaryUI";
import ExitConfirmationPopup from "../../features/Dashboard/components/ExitConfirmationPopup";
/**
 * Dashboard page constains the dashboard component
 */
const DashboardPage = () => {
  const checkBetaFeatureEligibility = useDashboardData();
  const { exitFlag, handleExitFlag } = useExit();
  const fetchBetaFeaturesFailed = useSelector((state: RootState) => state.globalStore.fetchBetaFeaturesFailed);

  return <>
    {
      fetchBetaFeaturesFailed ? <ErrorBoundaryUI refreshFunc={checkBetaFeatureEligibility} /> : <div className="dashboard-page">
        <Dashboard />
        <ExitConfirmationPopup isOpen={exitFlag} handleClose={handleExitFlag} />
      </div>
    }
  </>
}

export default DashboardPage;