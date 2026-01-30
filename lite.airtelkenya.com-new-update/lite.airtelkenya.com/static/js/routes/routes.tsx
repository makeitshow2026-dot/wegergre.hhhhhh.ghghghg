import { Route, Routes, useLocation } from "react-router-dom";
import { ReactElement, Suspense, lazy, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../Redux";
import { store } from "../Redux";
import { ACCESS_TYPES, DISMISSED } from "../data/constants";
import { storeAthsEvent } from "../helpers/commonHelpers";
import { ga4Initialize, sendGA4Event, sendGA4PageView } from "../services/ga4";
import * as routes from "./routeConstants";
import { buyBundle } from "./routeConstants";
import { getSkeletonBlock } from "./routeSkeletons"
import { Skeleton } from "../components/SkeletonCard";
import { AuthRoute, getDefaultElement } from "./authRoute";
import { eventTrackerInitialize } from "../services/eventService";
import HePageLoader from "../components/HePageLoader";

const LogOut = lazy(() => import('../pages/LogOut')),
  DashboardPage = lazy(() => import('../pages/Dashboard/DashboardPage')),
  Balance = lazy(() => import('../pages/Balance')),
  AMPinError = lazy(() => import('../pages/AMPinError')),
  SendMoney = lazy(() => import('../pages/SendMoney')),
  BuyAirtimePageV2 = lazy(() => import('../pages/BuyAirtimePageV2/BuyAirtimePageV2')),
  AppSettingsPage = lazy(() => import('../pages/AppSettingsPage/AppSettingsPage')),
  HelpAndSupportPage = lazy(() => import('../pages/HelpAndSupportPage/HelpAndSupportPage')),
  AMTransactionHistory = lazy(() => import('../pages/AMTransactionHistory')),
  PaymentMethodPage = lazy(() => import('../pages/PaymentMethodPageV2/PaymentMethodPage')),
  SuccessV2 = lazy(() => import('../pages/SuccessV2/SuccessV2')),
  WithDrawCashPage = lazy(() => import('../pages/WithDrawCash')),
  FailurePageV2 = lazy(() => import('../pages/FailurePageV2/FailurePageV2')),
  InProgressPage = lazy(() => import("../pages/InProgressPage/InProgressPage")),
  BuyGoodsPage = lazy(() => import("../pages/BuyGoodsPage")),
  BuyBundlePagev2 = lazy(() => import("../pages/BuyBundlePageV2")),
  LanguagePage = lazy(() => import('../pages/LanguagePage/LanguagePage')),
  LoginErrorPage = lazy(() => import("../pages/LoginErrorV2")),
  LoginPage = lazy(() => import("../pages/LoginV2")),
  ChangePin = lazy(() => import("../pages/ChangePin")),
  AMForgotPinPage = lazy(() => import("../pages/AMForgotPinPage/AMForgotPinPage")),
  FAQPage = lazy(() => import("../pages/FAQPage/FAQPage")),
  SelectLoanPage = lazy(() => import("../pages/SelectLoanPage/SelectLoanPage")),
  RepayLoanPage = lazy(() => import("../pages/RepayLoan/RepayLoanPage")),
  AirtimeLoan = lazy(() => import("../pages/AirtimeLoan/AirtimeLoan")),
  LoanTransactionHistoryPage = lazy(() => import("../pages/LoanTransactionHistory/LoanTransactionHistoryPage")),
  PayBillPageV2 = lazy(() => import("../pages/PayBillPageV2")),
  ActivePacks = lazy(() => import("../features/BalanceV2/components/ActivePacks/ActivePacks")),
  IncompatiblePage = lazy(() => import("../pages/IncompatiblePage")),
  SetQuestionPage = lazy(() => import("../pages/SetQuestion")),
  TransactionDetailsPage = lazy(() => import("../pages/TransactionDetailsPage")),
  GSMTransactionHistory = lazy(()=>import("../pages/GSMTransactionHistory")),
  TransactionSummarysModal = lazy(() => import("../components/TransactionHistory/components/TransactionDetailsModal"));
interface IRoute {
  path: string;
  element: ReactElement;
  access: string | string[];
}

const AppRoutes = () => {

  const eventsEnabled = useSelector((state: RootState) => state.config?.launchConfig?.customEventMgmtConfig?.eventsEnabled),
    location = useLocation();

  useEffect(() => {
    let ele = document.getElementById("add-to-homescreen");
    if ("onbeforeinstallprompt" in window) {
      window.addEventListener("beforeinstallprompt", beforeInstallPrompt);
    }
    function beforeInstallPrompt(evt: any) {
      evt.preventDefault();
      storeAthsEvent(evt);
      if (ele) {
        ele.addEventListener('click', async function () {
          evt?.prompt();
          const { outcome } = await evt?.userChoice;
          if (outcome === DISMISSED)
            window.location.reload();
          storeAthsEvent({});
        });
      }
    }
    if (process.env.NODE_ENV === "production" && store.getState().config?.launchConfig?.disableRightClick) {
      window.oncontextmenu = function () {
        return false;
      }
    }
    ga4Initialize();
    eventTrackerInitialize();
    if (window?.matchMedia('(display-mode: standalone)')?.matches) {
      sendGA4Event({ category: "login", action: "trafficsource_newlogin_phone" });
    } else {
      sendGA4Event({ category: "login", action: "trafficsource_newlogin_link" });
    }
    return () => {
      if (ele)
        ele.removeEventListener("click", function () { });
      window.removeEventListener("beforeinstallprompt", (e) => {
        // Prevent Chrome 67 and earlier from automatically showing the prompt
        storeAthsEvent({});
        e.preventDefault();
      });
    };
  }, []);

  useEffect(() => {
    sendGA4PageView();
  }, [location.pathname]);

  // List of routes in objects format with there path, mapped element, access info.
  const element = [
    {
      path: "/",
      element: <LoginPage />,
      access: ACCESS_TYPES.PUBLIC,
    },
    {
      path: routes.LOGIN_ROUTE,
      element: <LoginPage />,
      access: ACCESS_TYPES.PUBLIC,
    },
    {
      path: routes.LOG_OUT,
      element: <LogOut />,
      access: ACCESS_TYPES.PUBLIC,
    },
    {
      path: routes.IN_COMPATIBLE,
      element: <IncompatiblePage />,
      access: ACCESS_TYPES.PUBLIC,
    },
    {
      path: routes.HE_Error,
      element: <LoginErrorPage />,
      access: ACCESS_TYPES.PUBLIC,
    },
    {
      path: routes.HOME_PAGE,
      element: <DashboardPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: buyBundle.BUNDLE_MENU,
      element: <BuyBundlePagev2 />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.recharge.RECHARGE,
      element: <BuyAirtimePageV2 />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.APP_SETTINGS_ROUTE,
      element: <AppSettingsPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.HELP_AND_SUPPORT_ROUTE,
      element: <HelpAndSupportPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.PAYMENT_METHODS_ROUTE,
      element: <PaymentMethodPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.SUCCESS_V2,
      element: <SuccessV2 />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.FAILED_V2,
      element: <FailurePageV2 />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.IN_PROGRESS_ROUTE,
      element: <InProgressPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.balanceRoute.BALANCE,
      element: <Balance />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.AM_PIN_ERROR_RT,
      element: <AMPinError />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.SEND_MONEY,
      element: <SendMoney />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.airtelMoney.TRANSACTION_HISTORY,
      element: <AMTransactionHistory />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.WITHDRAW_CASH,
      element: <WithDrawCashPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.BUY_GOODS_RT,
      element: <BuyGoodsPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.balanceRoute.ACTIVE_PACKS,
      element: <ActivePacks />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.airtelMoney.SET_QUESTION,
      element: <SetQuestionPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.LANGUAGE_ROUTE,
      element: <LanguagePage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.TRANSACTION_DETAILS_ROUTE,
      element: <TransactionDetailsPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.CHANGE_PIN_ROUTE,
      element: <ChangePin />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.airtelMoney.FORGOT_PIN,
      element: <AMForgotPinPage />,
      access: ACCESS_TYPES.PROTECTED
    },
    {
      path: routes.FAQ_ROUTE,
      element: <FAQPage />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.AIRTIME_LOAN,
      element: <AirtimeLoan />,
      access: ACCESS_TYPES.PROTECTED
    },
    {
      path: routes.REPAY_AIRTIME_LOAN,
      element: <RepayLoanPage />,
      access: ACCESS_TYPES.PROTECTED
    },
    {
      path: `${routes.SELECT_LOAN}/:id`,
      element: <SelectLoanPage />,
      access: ACCESS_TYPES.PROTECTED
    },
    {
      path: routes.LOAN_TRANSACTION_HISRTORY,
      element: <LoanTransactionHistoryPage />,
      access: ACCESS_TYPES.PROTECTED
    },
    {
      path: routes.PAY_BILL,
      element: <PayBillPageV2 />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.GSM_HISTORY,
      element: <GSMTransactionHistory />,
      access: ACCESS_TYPES.PROTECTED,
    },
    {
      path: routes.GSM_HISTORY_SUMMARY,
      element: <TransactionSummarysModal />,
      access: ACCESS_TYPES.PROTECTED,
    }
  ];

  // Function to return the list of routes available for user to navigate.
  const getRouteList = () => {
    return element?.map((route: IRoute) => {
      const { path, element, access } = route;
      return (
        <Route key={path} path={path} element={<AuthRoute accessType={access}>{element}</AuthRoute>} />
      );
    })
  }

  const showHeLoader = () =>{
    return window.location.pathname === '/' || window.location.pathname === '/login'
  }

  return <Suspense fallback={showHeLoader() ?<HePageLoader/>:<Skeleton {...getSkeletonBlock()} />}>
    <Routes>
      {getRouteList()}
      <Route path="*" element={getDefaultElement()} />
    </Routes>
  </Suspense>
};

export default AppRoutes;